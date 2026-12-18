/*
 * Provenance Desk: bring-your-own-key AI layer.
 *
 * Exposes window.ProvenanceLLM with:
 *   sampler()          -> a function sample(prompt, opts) -> Promise<{text}>, with sample.json(prompt, opts) -> Promise<object>
 *                         or null when no provider is configured.
 *   downloads          -> { save({filename, data}) } using a normal browser download.
 *   settings / save()  -> provider settings kept in this browser only.
 *
 * Errors carry a `code` the app already understands:
 *   not_granted, rate_limited, prompt_too_large, refused, invalid_json, cancelled, auth, network.
 *
 * Nothing is sent anywhere except the provider URL the user configures.
 */
(() => {
  'use strict';

  const KEY = 'provenance-desk.llm';
  const PROVIDERS = {
    anthropic: { label: 'Anthropic (Claude)', baseUrl: 'https://api.anthropic.com', model: 'claude-sonnet-5-5' },
    openai: { label: 'OpenAI-compatible (OpenAI, OpenRouter, Ollama, LM Studio)', baseUrl: 'https://api.openai.com/v1', model: '' }
  };

  function load() {
    const read = store => { try { return JSON.parse(store.getItem(KEY) || 'null'); } catch { return null; } };
    const s = read(localStorage) || read(sessionStorage) || {};
    return { provider: 'anthropic', baseUrl: '', model: '', apiKey: '', remember: false, ...s };
  }
  let settings = load();

  function save(next) {
    settings = { ...settings, ...next };
    const json = JSON.stringify(settings);
    try {
      localStorage.removeItem(KEY); sessionStorage.removeItem(KEY);
      (settings.remember ? localStorage : sessionStorage).setItem(KEY, json);
    } catch { /* storage blocked: settings live for this page only */ }
  }

  function err(code, message) { const e = new Error(message || code); e.code = code; return e; }

  function configured() {
    const p = settings.provider;
    if (p === 'anthropic') return !!settings.apiKey;
    // Local servers such as Ollama need no key, but do need a model name.
    return !!(settings.model || '').trim();
  }

  function base() {
    return (settings.baseUrl || PROVIDERS[settings.provider].baseUrl).replace(/\/+$/, '');
  }
  function model() {
    return (settings.model || PROVIDERS[settings.provider].model || '').trim();
  }

  function httpError(status, bodyText) {
    const t = (bodyText || '').toLowerCase();
    if (status === 401 || status === 403) return err('auth', 'The API key was rejected.');
    if (status === 429) return err('rate_limited');
    if (status === 413 || /too long|context length|maximum context|too many tokens/.test(t)) return err('prompt_too_large');
    return err('network', `Provider returned HTTP ${status}.`);
  }

  async function readSSE(res, onData, signal) {
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    for (;;) {
      if (signal && signal.aborted) { try { reader.cancel(); } catch {} throw err('cancelled'); }
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (!data || data === '[DONE]') continue;
        try { onData(JSON.parse(data)); } catch { /* ignore keep-alives and partial frames */ }
      }
    }
  }

  async function callAnthropic(prompt, { signal, onText, maxTokens }) {
    const res = await fetch(base() + '/v1/messages', {
      method: 'POST', signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': settings.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({ model: model(), max_tokens: maxTokens || 4096, stream: true, messages: [{ role: 'user', content: prompt }] })
    });
    if (!res.ok) throw httpError(res.status, await res.text().catch(() => ''));
    let text = '', stop = null;
    await readSSE(res, ev => {
      if (ev.type === 'content_block_delta' && ev.delta && typeof ev.delta.text === 'string') {
        text += ev.delta.text; if (onText) onText({ text });
      } else if (ev.type === 'message_delta' && ev.delta) {
        stop = ev.delta.stop_reason || stop;
      } else if (ev.type === 'error') {
        throw err('network', (ev.error && ev.error.message) || 'Provider error');
      }
    }, signal);
    if (stop === 'refusal') throw err('refused');
    return { text };
  }

  async function callOpenAI(prompt, { signal, onText, maxTokens }) {
    const headers = { 'content-type': 'application/json' };
    if (settings.apiKey) headers.authorization = 'Bearer ' + settings.apiKey;
    const res = await fetch(base() + '/chat/completions', {
      method: 'POST', signal, headers,
      body: JSON.stringify({ model: model(), max_tokens: maxTokens || 4096, stream: true, messages: [{ role: 'user', content: prompt }] })
    });
    if (!res.ok) throw httpError(res.status, await res.text().catch(() => ''));
    let text = '';
    await readSSE(res, ev => {
      const d = ev.choices && ev.choices[0] && ev.choices[0].delta;
      if (d && typeof d.content === 'string') { text += d.content; if (onText) onText({ text }); }
    }, signal);
    return { text };
  }

  function extractJSON(text) {
    const t = String(text || '').replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
    try { return JSON.parse(t); } catch {}
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch {} }
    throw err('invalid_json');
  }

  function sampler() {
    if (!configured()) return null;
    const call = async (prompt, opts = {}) => {
      try {
        return settings.provider === 'anthropic' ? await callAnthropic(prompt, opts) : await callOpenAI(prompt, opts);
      } catch (e) {
        if (e && e.name === 'AbortError') throw err('cancelled');
        if (e && e.code) throw e;
        // fetch() throws TypeError for CORS and offline failures.
        throw err('network', 'Could not reach the provider. Check the URL, your connection and CORS settings.');
      }
    };
    const sample = (prompt, opts) => call(prompt, opts);
    sample.json = async (prompt, opts = {}) => extractJSON((await call(prompt + '\n\nReply with JSON only, no code fences.', opts)).text);
    return sample;
  }

  const downloads = {
    async save({ filename, data }) {
      const blob = data instanceof Blob ? data : new Blob([data]);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }
  };

  window.ProvenanceLLM = { PROVIDERS, get settings() { return { ...settings }; }, save, configured, sampler, downloads, model };
})();
