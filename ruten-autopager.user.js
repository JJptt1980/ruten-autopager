// ==UserScript==
// @name         露天賣場自動翻頁
// @namespace    https://github.com/JJptt1980
// @version      1.12
// @description  露天賣場頁捲到底自動載入下一頁；左下角「公仔總覽」一次抓 6 家信任賣場的新上架商品，依主題篩選、跨店比價
// @match        https://www.ruten.com.tw/store/*
// @run-at       document-idle
// @grant        none
// @homepageURL  https://github.com/JJptt1980/ruten-autopager
// @updateURL    https://raw.githubusercontent.com/JJptt1980/ruten-autopager/main/ruten-autopager.user.js
// @downloadURL  https://raw.githubusercontent.com/JJptt1980/ruten-autopager/main/ruten-autopager.user.js
// ==/UserScript==

// 載入器：真正的程式在 ruten-autopager.core.js，每次開頁從 GitHub 抓最新版來跑，
// 這樣主程式改版後使用者重新整理就是新版，不用等篡改猴更新、也不用按「更新」。
// - 抓到的程式和 commit 存在 localStorage 的 rtap_core；5 分鐘內直接用存的，不重抓。
// - 超過 5 分鐘先問 GitHub API 最新 commit（3 秒沒回就算了），一樣就用存的；
//   不一樣就用 commit 的網址抓新程式（commit 網址不會被快取，分支網址會快取約 5 分鐘）。
// - GitHub 連不上或被限流時，用上次存的照常跑；完全沒存過才改抓分支網址。
// 這個檔只有載入方式要改時才動（並調高 @version）；平常改版只改 core.js。
(function () {
  'use strict';
  const REPO = 'JJptt1980/ruten-autopager';
  const FILE = 'ruten-autopager.core.js';
  const KEY = 'rtap_core';
  const TTL = 5 * 60 * 1000;

  let c = null;
  try { c = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* 沒存過 */ }
  const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* 存不下就算了 */ } };
  const run = (code) => {
    try { new Function(code)(); } catch (e) { console.error('[露天腳本] 主程式出錯', e); }
  };
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('逾時')), ms))]);

  (async () => {
    if (c && c.code && Date.now() - c.at < TTL) return run(c.code);
    let sha = null;
    try {
      const r = await withTimeout(fetch(`https://api.github.com/repos/${REPO}/commits/main`), 3000);
      if (r.ok) sha = (await r.json()).sha || null;
    } catch (e) { /* 連不上就用存的 */ }
    if (c && c.code && (!sha || sha === c.sha)) {
      save({ ...c, at: Date.now() });
      return run(c.code);
    }
    try {
      const url = `https://raw.githubusercontent.com/${REPO}/${sha || 'main'}/${FILE}`;
      const code = await withTimeout(fetch(url, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.status)))), 8000);
      save({ sha: sha || '', code, at: Date.now() });
      run(code);
    } catch (e) {
      if (c && c.code) run(c.code);
      else console.error('[露天腳本] 抓不到主程式', e);
    }
  })();
})();
