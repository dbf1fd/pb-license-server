/* View: Discord Bot Console (Panels Editor + Auto-Reply Texts) */
(() => {
  'use strict';
  const { $, esc, ico, fmtTs, debounceRaf, toast, modal } = UI;
  const { api, errMsg } = App;

  let mounted = false;
  let curPanelId = null, panels = [], btnMeta = [], templates = [];
  let channels = [], members = [], lastChId = '', lastChName = '', lastGuildId = '';
  let textDefs = [], curTextKey = '';

  const parseBtns = (s) => { try { const v = JSON.parse(s || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  const normBtns = (l) => (Array.isArray(l) ? l : parseBtns(l)).map((e) => (typeof e === 'string' ? { id: e } : e)).filter((e) => e && e.id);
  const metaOf = (id) => btnMeta.find((m) => m.id === id) || {};

  const mdHtml = (t) => esc(t || '')
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener" style="color:#00a8fc">$1</a>');

  const prettyMentions = (t) => esc(t || '')
    .replace(/&lt;@!?(\d+)&gt;/g, (_, id) => { const u = members.find((x) => x.id === id); return '<span class="mention">@' + esc(u ? u.name : id) + '</span>'; })
    .replace(/&lt;#(\d+)&gt;/g, (_, id) => { const c = channels.find((x) => x.id === id); return '<span class="mention">#' + esc(c ? c.name : id) + '</span>'; });

  const insertAt = (el, txt) => {
    const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? s;
    el.value = el.value.slice(0, s) + txt + el.value.slice(e);
    el.focus(); el.selectionStart = el.selectionEnd = s + txt.length;
  };

  function mount() {
    if (mounted) return;
    mounted = true;
    $('view-discord').innerHTML = `
      <div class="subtabs" id="dcTabs">
        <button class="subtab active" data-sub="panels">${ico('bot', 'sm')} แผงข้อความ Discord</button>
        <button class="subtab" data-sub="texts">${ico('message', 'sm')} ข้อความอัตโนมัติของบอท</button>
        <button class="subtab" data-sub="ai">${ico('sparkles', 'sm')} AI ผู้ช่วย (OpenCode) & ผูกคีย์</button>
      </div>

      <div id="dcPanePanels" class="card">
        <div class="card-head">
          <div><h2>${ico('bot')} ศูนย์ควบคุมแผงข้อความ Discord</h2><span class="hint">เลือกแผงซ้าย หรือวางลิงก์ข้อความ → แก้ไข → บันทึก</span></div>
          <span id="pTarget" class="badge">ยังไม่ได้เลือกข้อความ</span>
        </div>
        <div class="card-body bot-console">
          <aside class="bot-side">
            <div class="row" style="gap:6px">
              <input id="pSearch" placeholder="ค้นหาแผง..." style="flex:1;min-width:0" />
              <button id="btnPNew" class="btn primary xs" type="button">+ ใหม่</button>
            </div>
            <div id="pList" class="panel-list"></div>
            <div class="field">
              <span>ห้องในเซิร์ฟเวอร์</span>
              <div class="row" style="gap:4px">
                <select id="gChan" style="flex:1;min-width:0"><option value="">-- โหลดห้อง --</option></select>
                <button id="btnLoadCh" class="btn ghost xs" type="button">โหลด</button>
              </div>
            </div>
            <div class="field">
              <span>ข้อความบอทในห้องที่เลือก</span>
              <div id="chMsgs" class="panel-list" style="max-height:200px"><div class="sub" style="padding:6px">เลือกห้องเพื่อโหลดข้อความ</div></div>
              <button id="btnNewHere" class="btn ghost xs" type="button" disabled>+ ข้อความใหม่ในห้องนี้</button>
            </div>
          </aside>

          <div class="stack" style="gap:10px;min-width:0">
            <div class="row wrap" style="gap:6px">
              <input id="pLink" class="mono" style="flex:1;min-width:220px" placeholder="วางลิงก์ข้อความ Discord (https://discord.com/channels/...) หรือ Channel ID" />
              <button id="btnDiscover" class="btn primary xs" type="button">ดึงข้อความ</button>
            </div>

            <div class="panel-editor">
              <div class="stack" style="gap:8px;min-width:0">
                <div class="form-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">
                  <label class="field"><span>ชื่อแผง</span><input id="pName" placeholder="support-ticket" /></label>
                  <label class="field"><span>Channel ID</span><input id="pChan" class="mono" /></label>
                  <label class="field"><span>Message ID</span><input id="pMsg" class="mono" /></label>
                </div>
                <div class="field"><span>เทมเพลตสำเร็จรูป</span><div id="pPresets" class="tpl-grid"></div></div>
                <label class="field"><span>ข้อความนำ (เหนือ Embed · mention ได้)</span><textarea id="pContent" rows="2" class="mono"></textarea></label>
                <div class="row wrap" style="gap:6px">
                  <select id="mMember" style="flex:1;min-width:120px"><option value="">@ ผู้ใช้...</option></select>
                  <button id="btnInsMem" class="btn xs" type="button">@ แทรก</button>
                  <select id="mChan" style="flex:1;min-width:120px"><option value=""># ห้อง...</option></select>
                  <button id="btnInsCh" class="btn xs" type="button"># แทรก</button>
                </div>
                <label class="field"><span>หัวข้อ Embed</span><input id="pTitle" maxlength="256" /></label>
                <div class="de-style-box">
                  <div class="row between wrap" style="gap:6px;margin-bottom:8px">
                    <strong style="font-size:12px">แต่งภาพ & สี Embed (ธีม Royal VFX)</strong>
                    <button type="button" id="btnRoyalPreset" class="btn primary xs">${ico('sparkles', 'sm')} แต่งธีม Royal อัตโนมัติ</button>
                  </div>
                  <div class="two-col" style="gap:8px;margin-bottom:8px">
                    <label class="field"><span>ชื่อแบรนด์ด้านบน (Author)</span><input id="pAuthor" maxlength="120" placeholder="YORUR5R5 × HIGHTBLACK" /></label>
                    <label class="field"><span>สีแถบซ้าย Embed</span>
                      <div class="row" style="gap:5px">
                        <input id="pColor" class="mono" style="width:94px" placeholder="#8b5cf6" maxlength="7" />
                        <div class="row wrap" id="pColorSw" style="gap:4px">
                          <button type="button" class="dc-sw" data-col="#8b5cf6" style="background:#8b5cf6" title="Royal Violet"></button>
                          <button type="button" class="dc-sw" data-col="#c026d3" style="background:#c026d3" title="Plasma Magenta"></button>
                          <button type="button" class="dc-sw" data-col="#22c55e" style="background:#22c55e" title="Green"></button>
                          <button type="button" class="dc-sw" data-col="#38bdf8" style="background:#38bdf8" title="Sky"></button>
                          <button type="button" class="dc-sw" data-col="#f59e0b" style="background:#f59e0b" title="Gold"></button>
                          <button type="button" class="dc-sw" data-col="#ef4444" style="background:#ef4444" title="Red"></button>
                        </div>
                      </div>
                    </label>
                  </div>
                  <label class="field" style="margin-bottom:8px">
                    <div class="row between wrap" style="gap:4px">
                      <span>รูปแบนเนอร์ใต้ข้อความ (Image / GIF)</span>
                      <div class="row wrap" style="gap:4px">
                        <button type="button" class="btn ghost xs" data-imgp="vfx">VFX GIF</button>
                        <button type="button" class="btn ghost xs" data-imgp="hero">Hero</button>
                        <button type="button" class="btn ghost xs" data-imgp="og">OG Banner</button>
                        <button type="button" class="btn ghost xs" data-imgp="div">เส้นคั่น</button>
                        <button type="button" class="btn ghost xs" data-imgp="">ไม่ใส่</button>
                      </div>
                    </div>
                    <input id="pImg" class="mono" placeholder="https://..." />
                  </label>
                  <label class="field">
                    <div class="row between wrap" style="gap:4px">
                      <span>โลโก้มุมขวาบน (Thumbnail)</span>
                      <div class="row wrap" style="gap:4px">
                        <button type="button" class="btn ghost xs" data-thp="logo">โลโก้หลัก</button>
                        <button type="button" class="btn ghost xs" data-thp="crown">มงกุฎ</button>
                        <button type="button" class="btn ghost xs" data-thp="shield">โล่มงกุฎ</button>
                        <button type="button" class="btn ghost xs" data-thp="">ไม่ใส่</button>
                      </div>
                    </div>
                    <input id="pThumb" class="mono" placeholder="https://..." />
                  </label>
                </div>
                <label class="field">
                  <div class="row between"><span>รายละเอียด (Markdown)</span>
                    <div class="row" style="gap:3px">
                      <button type="button" class="btn ghost xs" data-md="### |">H3</button>
                      <button type="button" class="btn ghost xs" data-md="**|**"><b>B</b></button>
                      <button type="button" class="btn ghost xs" data-md="*|*"><i>I</i></button>
                      <button type="button" class="btn ghost xs" data-md="\`|\`">&lt;/&gt;</button>
                      <button type="button" class="btn ghost xs" data-md="> |">&gt;</button>
                      <button type="button" class="btn ghost xs" data-md="━━━━━━━━━━━━━━━━━━━━\n|">──</button>
                      <button type="button" class="btn ghost xs" data-md="[|](https://)">🔗</button>
                    </div>
                  </div>
                  <textarea id="pDesc" rows="9" class="mono"></textarea>
                  <span class="sub"><span id="pDescCnt">0</span>/4096</span>
                </label>
                <label class="field"><span>Footer</span><input id="pFooter" maxlength="2048" /></label>
                <div class="field"><span>ปุ่มใต้ข้อความ</span><div id="pButtons" class="stack" style="gap:4px"></div></div>
              </div>

              <div class="stack" style="gap:8px;position:sticky;top:0">
                <span class="sub" style="font-weight:600">ตัวอย่างใน Discord (สด)</span>
                <div id="pvContent" style="font-size:13px;white-space:pre-wrap"></div>
                <div id="pvEmbed" class="discord-embed">
                  <div class="de-top">
                    <div class="de-main">
                      <div id="pvAuthor" class="de-author hidden"><img src="/ui-assets/logo_256.png?v=1" alt="" /><span id="pvAuthorTxt"></span></div>
                      <div id="pvTitle" class="de-title"></div>
                      <div id="pvDesc" class="de-desc"></div>
                    </div>
                    <img id="pvThumb" class="de-thumb hidden" alt="" />
                  </div>
                  <img id="pvImg" class="de-img hidden" alt="" />
                  <div id="pvFooter" class="de-footer"></div>
                  <div id="pvBtns" class="preview-buttons"></div>
                </div>
              </div>
            </div>

            <div class="row between wrap" style="padding-top:10px;border-top:1px solid var(--border)">
              <span id="pStatusMsg" class="sub"></span>
              <div class="row wrap" style="gap:6px">
                <button id="btnPClear" class="btn ghost xs" type="button">ล้างฟอร์ม</button>
                <button id="btnPDel" class="btn danger xs" type="button" disabled>ลบแผง</button>
                <button id="btnPDup" class="btn ghost xs" type="button" disabled>ทำสำเนา</button>
                <button id="btnPPost" class="btn xs" type="button">โพสต์ใหม่ในห้องนี้</button>
                <button id="btnPSave" class="btn primary xs" type="button" disabled>บันทึก & อัปเดต</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div id="dcPaneTexts" class="card hidden">
        <div class="card-head">
          <div><h2>${ico('message')} ข้อความอัตโนมัติของบอท</h2><span class="hint">แก้แล้วมีผลทันทีไม่ต้อง deploy</span></div>
        </div>
        <div class="card-body bot-console">
          <aside class="bot-side"><div id="tList" class="panel-list" style="max-height:460px"></div></aside>
          <div class="stack" style="gap:10px;min-width:0">
            <label class="field"><span id="tLabel">เลือกข้อความด้านซ้าย</span>
              <textarea id="tContent" rows="7" class="mono" disabled></textarea>
              <span id="tDesc" class="sub"></span>
            </label>
            <div class="row wrap" style="gap:6px"><span class="sub">ตัวแปร:</span><div id="tVars" class="row wrap" style="gap:5px"></div></div>
            <div class="field"><span>เทมเพลตสำเร็จรูป</span><div id="tPresets" class="tpl-grid"></div></div>
            <div class="row between wrap">
              <span id="tMsg" class="sub"></span>
              <div class="row" style="gap:6px">
                <button id="btnTReset" class="btn ghost xs" type="button" disabled>คืนค่าเริ่มต้น</button>
                <button id="btnTSave" class="btn primary xs" type="button" disabled>บันทึกข้อความ</button>
              </div>
            </div>
            <div class="discord-embed"><div id="tPreview" class="de-desc"></div></div>
          </div>
        </div>
      </div>
      <div id="dcPaneAi" class="card hidden">
        <div class="card-head">
          <div>
            <h2>${ico('sparkles')} AI ผู้ช่วยใน Discord (OpenCode API) & ผูกคีย์ด้วยตัวเอง</h2>
            <span class="hint">ลูกค้ากดปุ่ม "ถาม AI ผู้ช่วย" หรือพิมพ์ /ask · /bind ในดิส → AI ดึงข้อมูลคีย์จริง + แนบปุ่มผูกคีย์/รับโปรแกรมให้ทันที</span>
          </div>
          <div class="row wrap" style="gap:6px">
            <span id="aiKeyBadge" class="badge">ยังไม่ได้ใส่ API Key</span>
            <button id="btnAiRegCmd" class="btn xs" type="button">${ico('send', 'sm')} ลงทะเบียน /ask & /bind</button>
          </div>
        </div>
        <div class="card-body stack" style="gap:14px">
          <div class="row wrap" style="gap:16px">
            <label class="row" style="cursor:pointer"><input type="checkbox" id="aiEnabled" /> <strong>เปิดใช้งาน AI ผู้ช่วยใน Discord</strong></label>
            <label class="row" style="cursor:pointer"><input type="checkbox" id="aiSelfBind" /> <strong>อนุญาตให้ลูกค้าผูกคีย์ที่ยังว่างเข้า Discord เอง (/bind & ปุ่มผูกคีย์)</strong></label>
          </div>

          <div class="two-col" style="gap:12px">
            <label class="field">
              <span>OpenCode API Key <span id="aiKeyHint" class="muted"></span></span>
              <input id="aiApiKey" type="password" class="mono" autocomplete="new-password" placeholder="วาง OpenCode API Key (เว้นว่าง = ใช้ค่าเดิม)" />
            </label>
            <label class="field">
              <div class="row between wrap" style="gap:4px">
                <span>Model</span>
                <div class="row wrap" style="gap:4px">
                  <button type="button" class="btn ok xs" data-aifree="deepseek-v4.1-flash-free" title="deepseek-v4.1-flash-free">DeepSeek V4.1 Flash 1214 Free</button>
                  <button type="button" class="btn ok xs" data-aifree="flint-v1.1-free" title="flint-v1.1-free">Flint 1.1 Free</button>
                  <button type="button" class="btn ok xs" data-aifree="hy4-flash-free" title="hy4-flash-free">Hy4.1 flash Free</button>
                  <button type="button" class="btn ok xs" data-aifree="iceman-free" title="iceman-free">Iceman Free</button>
                  <button type="button" class="btn ok xs" data-aifree="jev-1.13-free" title="jev-1.13-free">Jev 1.13 Free</button>
                  <button type="button" class="btn ok xs" data-aifree="mimo-v2.6-flash-free" title="mimo-v2.6-flash-free">MiMo-V2.6-Flash Free</button>
                  <button type="button" class="btn ok xs" data-aifree="muse-ember-1.1-free" title="muse-ember-1.1-free">Muse Ember 1.1 Free</button>
                  <button type="button" class="btn ok xs" data-aifree="nemotron-3.5-lightning-free" title="nemotron-3.5-lightning-free">Nemotron 3.5 Lightning Free</button>
                  <button type="button" class="btn ok xs" data-aifree="nemotron-3.5-super-vl-free" title="nemotron-3.5-super-vl-free">Nemotron 3.5 Super VL Free</button>
                  <button type="button" class="btn ghost xs" data-aimod="deepseek-v4.1-flash">deepseek-v4.1-flash (Go)</button>
                  <button type="button" class="btn ghost xs" data-aimod="glm-5.3-flash">glm-5.3-flash</button>
                  <button type="button" class="btn ghost xs" data-aimod="kimi-k3.2-flash">kimi-k3.2-flash</button>
                </div>
              </div>
              <input id="aiModel" class="mono" placeholder="deepseek-v4.1-flash-free" />
            </label>
          </div>

          <div class="two-col" style="gap:12px">
            <label class="field">
              <div class="row between wrap" style="gap:4px">
                <span>Base URL (OpenAI-compatible)</span>
                <div class="row wrap" style="gap:4px">
                  <button type="button" class="btn ghost xs" data-aiurl="https://opencode.ai/zen/go/v1">OpenCode Go</button>
                  <button type="button" class="btn ghost xs" data-aiurl="https://opencode.ai/inference/go/openai/v1">Inference Go</button>
                  <button type="button" class="btn ghost xs" data-aiurl="https://opencode.ai/zen/v1">OpenCode Zen</button>
                </div>
              </div>
              <input id="aiBaseUrl" class="mono" placeholder="https://opencode.ai/zen/go/v1" />
            </label>
            <div class="two-col" style="gap:8px">
              <label class="field">
                <span>Max Tokens ต่อคำตอบ</span>
                <input id="aiMaxTok" type="number" min="120" max="1200" value="550" class="mono" />
              </label>
              <label class="field">
                <span>จำแชทต่อคน (ข้อความ · 0=ปิด)</span>
                <input id="aiMemTurns" type="number" min="0" max="30" value="12" class="mono" title="จำนวนข้อความย้อนหลังที่ AI จำให้ลูกค้าแต่ละคน (เช่น 12 = 6 รอบถาม-ตอบ) + จำประวัติซื้อ/คีย์/โน้ตอัตโนมัติ" />
              </label>
            </div>
          </div>

          <label class="field">
            <span>System Prompt (บุคลิกและกติกาการตอบของ AI)</span>
            <textarea id="aiSysPrompt" rows="4"></textarea>
          </label>

          <label class="field">
            <span>ฐานความรู้ร้าน / FAQ (วิธีติดตั้ง, วิธีแก้ Error, กติการ้าน — AI จะใช้ตอบลูกค้าตามนี้)</span>
            <textarea id="aiFaq" rows="6" placeholder="ใส่คู่มือติดตั้ง, วิธีแก้ปัญหาที่พบบ่อย, ช่องทางติดต่อ..."></textarea>
          </label>

          <div class="row between wrap" style="gap:8px;padding-top:8px;border-top:1px solid var(--border)">
            <div class="row wrap" style="gap:6px;flex:1;min-width:220px">
              <input id="aiTestPrompt" placeholder="พิมพ์คำถามทดสอบ AI..." style="flex:1;min-width:180px;max-width:340px" value="คีย์ยังไม่ผูก Discord ทำยังไงครับ" />
              <button id="btnAiTest" class="btn xs" type="button">${ico('play', 'sm')} ทดสอบ AI</button>
            </div>
            <button id="btnAiSave" class="btn primary" type="button">${ico('check', 'sm')} บันทึกการตั้งค่า AI</button>
          </div>
          <div id="aiTestOut" class="notice hidden" style="white-space:pre-wrap"></div>

          <div style="border-top:1px solid var(--border);padding-top:14px">
            <div class="row between wrap" style="gap:8px;margin-bottom:8px">
              <div>
                <strong style="font-size:13px">${ico('users', 'sm')} ความจำลูกค้าของ AI (ลูกค้าเก่า & ประวัติคุย)</strong>
                <span class="sub">AI จำชื่อ ประวัติซื้อ คีย์ที่เคยใช้ เกมที่เล่นประจำ แชทย้อนหลัง และโน้ตส่วนตัวของลูกค้าแต่ละคนอัตโนมัติ</span>
              </div>
              <div class="row" style="gap:6px">
                <button id="btnAiMemAdd" class="btn xs" type="button">${ico('plus', 'sm')} เพิ่มโน้ตลูกค้า</button>
                <button id="btnAiMemRef" class="btn ghost xs" type="button">${ico('refresh', 'sm')} รีเฟรช</button>
              </div>
            </div>
            <div class="table-wrap">
              <table class="data" style="min-width:680px">
                <thead><tr><th>ลูกค้า (Discord ID)</th><th>คุย / แชทที่จำ</th><th>โน้ตความจำระยะยาว</th><th>คุยล่าสุด</th><th style="width:140px">จัดการ</th></tr></thead>
                <tbody id="aiMemBody"><tr><td colspan="5" class="empty">กำลังโหลด...</td></tr></tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    $('dcTabs').addEventListener('click', (e) => {
      const b = e.target.closest('.subtab'); if (!b) return;
      $('dcTabs').querySelectorAll('.subtab').forEach((x) => x.classList.toggle('active', x === b));
      $('dcPanePanels').classList.toggle('hidden', b.dataset.sub !== 'panels');
      $('dcPaneTexts').classList.toggle('hidden', b.dataset.sub !== 'texts');
      $('dcPaneAi').classList.toggle('hidden', b.dataset.sub !== 'ai');
      if (b.dataset.sub === 'texts' && !textDefs.length) loadTexts();
      if (b.dataset.sub === 'ai') loadAiConfig();
    });
    const AI_BASE_ZEN = 'https://opencode.ai/zen/v1';
    const AI_BASE_GO = 'https://opencode.ai/zen/go/v1';
    const AI_FREE_MODELS = new Set(['deepseek-v4.1-flash-free', 'flint-v1.1-free', 'hy4-flash-free', 'iceman-free', 'jev-1.13-free', 'mimo-v2.6-flash-free', 'muse-ember-1.1-free', 'nemotron-3.5-lightning-free', 'nemotron-3.5-super-vl-free']);
    const AI_GO_MODELS = new Set(['deepseek-v4.1-flash', 'glm-5.3-flash', 'kimi-k3.2-flash']);
    const aiBaseForModel = (model) => {
      const m = String(model || '').trim();
      if (AI_FREE_MODELS.has(m) || /-free$/i.test(m)) return AI_BASE_ZEN;
      if (AI_GO_MODELS.has(m)) return AI_BASE_GO;
      return '';
    };
    const setAiModel = (model) => {
      const m = String(model || '').trim();
      $('aiModel').value = m;
      const base = aiBaseForModel(m);
      if (base) $('aiBaseUrl').value = base;
    };
    const syncAiBaseFromModel = () => {
      const base = aiBaseForModel($('aiModel').value);
      if (base) $('aiBaseUrl').value = base;
    };
    $('aiModel').addEventListener('input', syncAiBaseFromModel);
    $('aiModel').addEventListener('change', syncAiBaseFromModel);
    $('dcPaneAi').addEventListener('click', (e) => {
      const fr = e.target.closest('[data-aifree]'); if (fr) { setAiModel(fr.dataset.aifree); toast('สลับเป็นโหมดฟรี OpenCode Zen แล้ว — กดทดสอบ AI ได้เลย'); return; }
      const m = e.target.closest('[data-aimod]'); if (m) { setAiModel(m.dataset.aimod); return; }
      const u = e.target.closest('[data-aiurl]'); if (u) { $('aiBaseUrl').value = u.dataset.aiurl; return; }
    });
    $('btnAiSave').onclick = async () => {
      const btn = $('btnAiSave'); btn.disabled = true;
      try {
        const r = await api('/api/admin/ai-config', {
          method: 'POST',
          body: JSON.stringify({
            enabled: $('aiEnabled').checked,
            allow_self_bind: $('aiSelfBind').checked,
            api_key: $('aiApiKey').value.trim(),
            base_url: $('aiBaseUrl').value.trim(),
            model: $('aiModel').value.trim(),
            max_tokens: Number($('aiMaxTok').value) || 550,
            memory_turns: Math.max(0, Math.min(30, Number($('aiMemTurns').value) || 0)),
            system_prompt: $('aiSysPrompt').value,
            faq: $('aiFaq').value
          })
        });
        $('aiApiKey').value = '';
        updateAiKeyBadge(r.has_api_key, r.api_key_masked);
        toast('บันทึกการตั้งค่า AI แล้ว');
      } catch (e) { toast(errMsg(e), 'err'); }
      finally { btn.disabled = false; }
    };
    $('btnAiTest').onclick = async () => {
      const btn = $('btnAiTest'), out = $('aiTestOut');
      btn.disabled = true; out.className = 'notice'; out.textContent = 'กำลังทดสอบเชื่อมต่อ OpenCode AI...';
      try {
        const r = await api('/api/admin/ai-test', {
          method: 'POST',
          body: JSON.stringify({
            api_key: $('aiApiKey').value.trim(),
            base_url: $('aiBaseUrl').value.trim(),
            model: $('aiModel').value.trim(),
            prompt: $('aiTestPrompt').value.trim()
          })
        });
        out.className = 'notice ok';
        out.textContent = `✅ ตอบกลับสำเร็จ (${r.model} · ${r.ms} ms):\n\n${r.reply}`;
      } catch (e) {
        out.className = 'notice err';
        out.textContent = '❌ ทดสอบไม่สำเร็จ: ' + errMsg(e);
      } finally { btn.disabled = false; }
    };
    $('btnAiRegCmd').onclick = async () => {
      const btn = $('btnAiRegCmd'); btn.disabled = true;
      try {
        const r = await api('/api/admin/discord/register-commands', { method: 'POST', body: '{}' });
        toast(`ลงทะเบียนคำสั่ง ${(r.registered || []).join(', ')} ในดิสแล้ว`);
      } catch (e) { toast(errMsg(e), 'err'); }
      finally { btn.disabled = false; }
    };
    $('btnAiMemRef').onclick = () => loadAiMemories(true);
    $('btnAiMemAdd').onclick = () => openAiMemModal({ discord_id: '', display_name: '', memory_summary: '' });
    $('aiMemBody').onclick = async (e) => {
      const ed = e.target.closest('[data-aim-ed]');
      if (ed) {
        const did = ed.dataset.aimEd;
        const m = aiMemories.find((x) => x.discord_id === did) || { discord_id: did };
        openAiMemModal(m);
        return;
      }
      const clr = e.target.closest('[data-aim-clr]');
      if (clr) {
        const did = clr.dataset.aimClr;
        if (!await modal.confirm({ title: 'ล้างความจำ AI ของลูกค้า', message: `ล้างประวัติแชทและโน้ต AI ของ Discord ID ${did}?`, okText: 'ล้างทั้งหมด', variant: 'danger' })) return;
        try {
          await api('/api/admin/ai-memories/clear', { method: 'POST', body: JSON.stringify({ discord_id: did, full: true }) });
          toast('ล้างความจำแล้ว'); loadAiMemories(false);
        } catch (err) { toast(errMsg(err), 'err'); }
      }
    };

    const debPreview = debounceRaf(renderPreview, 32);
    ['pContent', 'pTitle', 'pDesc', 'pFooter', 'pAuthor', 'pColor', 'pImg', 'pThumb'].forEach((id) => $(id).addEventListener('input', debPreview));
    const ASSET_BASE = location.origin + '/ui-assets/';
    const IMG_PRESETS = { vfx: ASSET_BASE + 'bonus_vfx.gif?v=1', hero: ASSET_BASE + 'dashboard_hero.webp?v=1', og: ASSET_BASE + 'discord_og.png?v=1', div: ASSET_BASE + 'div_crystal.webp?v=1', '': '' };
    const TH_PRESETS = { logo: ASSET_BASE + 'logo_256.png?v=1', crown: ASSET_BASE + 'emblem_crown.webp?v=1', shield: ASSET_BASE + 'emblem_shield.webp?v=1', '': '' };
    $('pColorSw').onclick = (e) => { const b = e.target.closest('[data-col]'); if (b) { $('pColor').value = b.dataset.col; renderPreview(); } };
    $('dcPanePanels').addEventListener('click', (e) => {
      const ip = e.target.closest('[data-imgp]');
      if (ip) { $('pImg').value = IMG_PRESETS[ip.dataset.imgp] ?? ''; renderPreview(); return; }
      const tp = e.target.closest('[data-thp]');
      if (tp) { $('pThumb').value = TH_PRESETS[tp.dataset.thp] ?? ''; renderPreview(); return; }
    });
    $('btnRoyalPreset').onclick = () => {
      $('pColor').value = '#8b5cf6';
      if (!$('pAuthor').value.trim()) $('pAuthor').value = 'YORUR5R5 × HIGHTBLACK';
      $('pThumb').value = TH_PRESETS.logo;
      $('pImg').value = IMG_PRESETS.vfx;
      if (!$('pFooter').value.trim()) $('pFooter').value = 'YORUR5R5 × HIGHTBLACK • ระบบอัตโนมัติ 24 ชม.';
      renderPreview();
      toast('ใส่ธีม Royal VFX แล้ว — กด "บันทึก & อัปเดต" เพื่อส่งเข้า Discord');
    };
    ['pChan', 'pMsg', 'pName'].forEach((id) => $(id).addEventListener('input', updateTarget));
    $('pSearch').addEventListener('input', debounceRaf(renderPanelList, 40));

    $('dcPanePanels').querySelectorAll('[data-md]').forEach((b) => {
      b.onclick = () => {
        const ta = $('pDesc'), [pre, post] = b.dataset.md.split('|');
        const s = ta.selectionStart, e = ta.selectionEnd;
        ta.value = ta.value.slice(0, s) + pre + ta.value.slice(s, e) + post + ta.value.slice(e);
        ta.focus(); ta.selectionStart = s + pre.length; ta.selectionEnd = s + pre.length + (e - s);
        renderPreview();
      };
    });

    $('mMember').onfocus = () => { if (!members.length) loadMembers(); };
    $('mChan').onfocus = () => { if (!channels.length) loadChannels(true); };
    $('btnLoadCh').onclick = () => loadChannels(false);
    $('btnInsMem').onclick = () => { if (!$('mMember').value) return; insertAt($('pContent'), `<@${$('mMember').value}> `); renderPreview(); };
    $('btnInsCh').onclick = async () => {
      let id = $('mChan').value;
      if (id === '__manual') {
        const raw = await modal.prompt({ title: 'กรอก Channel ID', placeholder: '123456789012345678' });
        id = (String(raw || '').match(/\d{10,}/) || [''])[0];
      }
      if (!id) return;
      insertAt($('pContent'), `<#${id}> `); renderPreview();
    };
    $('gChan').onchange = () => {
      const opt = $('gChan').selectedOptions[0]; if (!opt?.value) return;
      lastChId = opt.value; lastChName = opt.dataset.name || ''; lastGuildId = opt.dataset.guild || '';
      $('pChan').value = opt.value;
      $('pLink').value = `https://discord.com/channels/${lastGuildId}/${opt.value}`;
      if (!$('pName').value) $('pName').value = lastChName || ('panel-' + opt.value);
      updateTarget();
      loadChMessages(opt.value);
    };
    $('chMsgs').addEventListener('click', (e) => {
      const it = e.target.closest('.panel-item[data-mid]');
      if (it) focusMsg(lastChId || $('pChan').value.trim(), it.dataset.mid);
    });
    $('btnNewHere').onclick = () => {
      if (!lastChId) return;
      applyPanel({}); $('pName').value = (lastChName || 'panel') + '-new'; $('pChan').value = lastChId;
      renderBtns([]); renderPreview();
    };
    $('btnPNew').onclick = () => { applyPanel({}); $('pLink').value = ''; renderBtns(btnMeta.map((m) => m.id)); renderPreview(); };
    $('btnPClear').onclick = () => { applyPanel({}); $('pLink').value = ''; renderBtns([]); renderPreview(); };
    $('pLink').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('btnDiscover').click(); } };
    $('btnDiscover').onclick = () => {
      const raw = ($('pLink').value || $('pChan').value || '').trim();
      const link = raw.match(/channels\/\d+\/(\d+)(?:\/(\d+))?/);
      const ch = link ? link[1] : (/^\d{10,}$/.test(raw) ? raw : '');
      const mid = link ? (link[2] || '') : '';
      if (!ch) { toast('วางลิงก์ข้อความ Discord หรือ Channel ID', 'err'); return; }
      focusMsg(ch, mid);
    };
    $('btnPSave').onclick = async () => {
      try {
        const d = await api('/api/admin/panel', {
          method: 'POST', body: JSON.stringify({
            id: curPanelId, name: $('pName').value.trim(), channel_id: $('pChan').value.trim(), message_id: $('pMsg').value.trim(),
            content: $('pContent').value, title: $('pTitle').value.trim(), description: $('pDesc').value, footer: $('pFooter').value.trim(),
            color: $('pColor').value.trim(), author_name: $('pAuthor').value.trim(), image_url: $('pImg').value.trim(), thumbnail_url: $('pThumb').value.trim(),
            buttons: collectBtns()
          })
        });
        await loadPanel(d.id);
        $('pStatusMsg').textContent = 'อัปเดตข้อความใน Discord แล้ว';
        toast('อัปเดตแผง Discord แล้ว');
      } catch (e) { toast(errMsg(e), 'err'); }
    };
    $('btnPPost').onclick = async () => {
      const ch = $('pChan').value.trim();
      if (!ch) { toast('ต้องมี Channel ID ก่อน', 'err'); return; }
      if (!await modal.confirm({ title: 'โพสต์แผงใหม่ใน Discord', message: `โพสต์ข้อความใหม่ในห้อง ${lastChId === ch && lastChName ? '#' + lastChName : ch}?` })) return;
      try {
        const d = await api('/api/admin/panel/post', {
          method: 'POST', body: JSON.stringify({
            channel_id: ch, name: $('pName').value.trim(), content: $('pContent').value, title: $('pTitle').value.trim(),
            description: $('pDesc').value, footer: $('pFooter').value.trim(),
            color: $('pColor').value.trim(), author_name: $('pAuthor').value.trim(), image_url: $('pImg').value.trim(), thumbnail_url: $('pThumb').value.trim(),
            buttons: collectBtns()
          })
        });
        await loadPanel(d.id);
        toast('โพสต์แผงใหม่แล้ว');
      } catch (e) { toast(errMsg(e), 'err'); }
    };
    $('btnPDup').onclick = async () => {
      if (!curPanelId) return;
      try { const d = await api('/api/admin/panel/duplicate', { method: 'POST', body: JSON.stringify({ id: curPanelId }) }); await loadPanel(d.id); toast('ทำสำเนาแผงแล้ว'); }
      catch (e) { toast(errMsg(e), 'err'); }
    };
    $('btnPDel').onclick = async () => {
      if (!curPanelId) return;
      const delMsg = $('pMsg').value.trim()
        ? await modal.confirm({ title: 'ลบข้อความใน Discord ด้วยไหม?', message: 'กด "ลบทั้งคู่" เพื่อลบข้อความในห้อง Discord ด้วย หรือ "เฉพาะในระบบ"', okText: 'ลบทั้งคู่', cancelText: 'เฉพาะในระบบ', variant: 'danger-solid' })
        : false;
      if (!await modal.confirm({ title: 'ยืนยันลบแผง', message: `ลบแผง "${$('pName').value || curPanelId}"?`, okText: 'ลบแผง', variant: 'danger-solid' })) return;
      try {
        await api('/api/admin/panel/delete', { method: 'POST', body: JSON.stringify({ id: curPanelId, delete_message: !!delMsg }) });
        applyPanel({}); await loadPanel(); toast('ลบแผงแล้ว');
      } catch (e) { toast(errMsg(e), 'err'); }
    };

    $('tContent').addEventListener('input', debounceRaf(renderTextPreview, 32));
    $('btnTSave').onclick = async () => {
      if (!curTextKey) return;
      try { await api('/api/admin/texts', { method: 'POST', body: JSON.stringify({ key: curTextKey, content: $('tContent').value }) }); await loadTexts(curTextKey); toast('บันทึกข้อความแล้ว'); }
      catch (e) { toast(errMsg(e), 'err'); }
    };
    $('btnTReset').onclick = async () => {
      if (!curTextKey || !await modal.confirm({ title: 'คืนค่าเริ่มต้น', message: 'รีเซ็ตข้อความนี้กลับเป็นค่าเริ่มต้น?' })) return;
      try { await api('/api/admin/texts/reset', { method: 'POST', body: JSON.stringify({ key: curTextKey }) }); await loadTexts(curTextKey); toast('คืนค่าเริ่มต้นแล้ว'); }
      catch (e) { toast(errMsg(e), 'err'); }
    };
  }

  function renderBtns(list) {
    const sel = normBtns(list);
    $('pButtons').innerHTML = btnMeta.map((m) => {
      const hit = sel.find((e) => e.id === m.id), on = !!hit, st = Number(hit?.style ?? m.defStyle) || 2;
      return `<div class="bb-row${on ? '' : ' off'}" data-id="${m.id}">
        <input type="checkbox" class="bb-on"${on ? ' checked' : ''} />
        <span class="truncate" style="font-size:11.5px" title="${esc(m.id)}">${esc(m.name)}</span>
        <input class="bb-lbl" maxlength="80" value="${esc(hit?.label ?? m.defLabel)}" />
        <input class="bb-emj" maxlength="8" value="${esc(hit?.emoji ?? m.defEmoji)}" />
        <select class="bb-st"><option value="1"${st === 1 ? ' selected' : ''}>น้ำเงิน</option><option value="2"${st === 2 ? ' selected' : ''}>เทา</option><option value="3"${st === 3 ? ' selected' : ''}>เขียว</option><option value="4"${st === 4 ? ' selected' : ''}>แดง</option></select>
      </div>`;
    }).join('') || '<div class="sub">ไม่มีรายการปุ่ม</div>';
    $('pButtons').oninput = debounceRaf(renderPreview, 32);
    $('pButtons').onchange = (e) => {
      const on = e.target.closest('.bb-on');
      if (on) on.closest('.bb-row').classList.toggle('off', !on.checked);
      renderPreview();
    };
    renderPreview();
  }

  function collectBtns() {
    const out = [];
    $('pButtons').querySelectorAll('.bb-row').forEach((r) => {
      if (!r.querySelector('.bb-on').checked) return;
      const id = r.dataset.id, m = metaOf(id);
      const label = r.querySelector('.bb-lbl').value.trim(), emoji = r.querySelector('.bb-emj').value.trim(), style = Number(r.querySelector('.bb-st').value) || 2;
      const def = label === (m.defLabel || '') && emoji === (m.defEmoji || '') && style === (m.defStyle || 2);
      out.push(def ? id : { id, label, emoji, style });
    });
    return out;
  }

  function renderPreview() {
    $('pvContent').innerHTML = prettyMentions($('pContent').value);
    const col = $('pColor').value.trim();
    $('pvEmbed').style.borderLeftColor = /^#[0-9a-fA-F]{6}$/.test(col) ? col : '#8b5cf6';
    const au = $('pAuthor').value.trim();
    $('pvAuthor').classList.toggle('hidden', !au);
    $('pvAuthorTxt').textContent = au;
    $('pvTitle').textContent = $('pTitle').value;
    $('pvDesc').innerHTML = mdHtml($('pDesc').value);
    const th = $('pThumb').value.trim();
    $('pvThumb').classList.toggle('hidden', !/^https?:\/\//i.test(th));
    if (/^https?:\/\//i.test(th)) $('pvThumb').src = th;
    const im = $('pImg').value.trim();
    $('pvImg').classList.toggle('hidden', !/^https?:\/\//i.test(im));
    if (/^https?:\/\//i.test(im)) $('pvImg').src = im;
    $('pvFooter').textContent = $('pFooter').value;
    $('pDescCnt').textContent = $('pDesc').value.length;
    $('pvBtns').innerHTML = collectBtns().map((b) => {
      const m = metaOf(typeof b === 'string' ? b : b.id);
      const lbl = (typeof b === 'string' ? m.defLabel : b.label) || m.defLabel || b.id;
      const emj = (typeof b === 'string' ? m.defEmoji : b.emoji) || '';
      const st = Number(typeof b === 'string' ? m.defStyle : b.style) || 2;
      return `<span class="s${st}">${esc(emj)} ${esc(lbl)}</span>`;
    }).join('');
  }

  function updateTarget() {
    const ch = $('pChan').value.trim(), mid = $('pMsg').value.trim();
    const el = $('pTarget');
    if (!ch || !mid) { el.className = 'badge'; el.textContent = 'ยังไม่ได้เลือกข้อความ'; $('btnPSave').disabled = true; return; }
    el.className = 'badge ' + (curPanelId ? 'ok' : 'warn');
    el.textContent = (curPanelId ? 'อัปเดตแผงเดิม: ' : 'สร้างแผงใหม่: ') + ch + ' · ' + mid;
    $('btnPSave').disabled = false;
  }

  function applyPanel(p) {
    curPanelId = p.id || null;
    $('pName').value = p.name || ''; $('pChan').value = p.channel_id || ''; $('pMsg').value = p.message_id || '';
    $('pContent').value = p.content || ''; $('pTitle').value = p.title || ''; $('pDesc').value = p.description || ''; $('pFooter').value = p.footer || '';
    $('pColor').value = p.color || ''; $('pAuthor').value = p.author_name || ''; $('pImg').value = p.image_url || ''; $('pThumb').value = p.thumbnail_url || '';
    renderBtns(p.buttons);
    $('btnPDel').disabled = !curPanelId; $('btnPDup').disabled = !curPanelId;
    renderPanelList(); updateTarget();
  }

  function renderPanelList() {
    const q = ($('pSearch').value || '').trim().toLowerCase();
    const items = panels.filter((p) => !q || [p.name, p.channel_id, p.message_id].some((v) => String(v || '').toLowerCase().includes(q)));
    $('pList').innerHTML = items.length ? items.map((p) => `<div class="panel-item${p.id === curPanelId ? ' active' : ''}" data-pid="${p.id}">
      <div class="truncate" style="font-weight:600;font-size:12px">${esc(p.name || ('panel-' + p.id))}</div>
      <span class="sub truncate">#${esc(p.channel_id || '-')} · ${esc(p.message_id || 'ยังไม่โพสต์')}</span>
    </div>`).join('') : '<div class="sub">ไม่พบแผง</div>';
    $('pList').onclick = (e) => { const it = e.target.closest('[data-pid]'); if (it) loadPanel(it.dataset.pid); };
  }

  async function loadPanel(id) {
    try {
      const data = await api('/api/admin/panel' + (id ? '?id=' + encodeURIComponent(id) : ''));
      panels = data.panels || [];
      if (!btnMeta.length) {
        const meta = await api('/api/admin/panel/meta');
        btnMeta = meta.buttons || [];
        templates = meta.templates || [];
        $('pPresets').innerHTML = templates.map((t, i) => `<div class="tpl-card" data-ti="${i}"><div style="font-weight:600;font-size:11.5px">${esc(t.name)}</div><span class="sub truncate">${esc(t.title || '')}</span></div>`).join('');
        $('pPresets').onclick = (e) => {
          const c = e.target.closest('[data-ti]'); if (!c) return;
          const t = templates[Number(c.dataset.ti)]; if (!t) return;
          $('pContent').value = t.content || ''; $('pTitle').value = t.title || '';
          $('pDesc').value = String(t.description || '').replace(/\{origin\}/g, location.origin);
          $('pFooter').value = t.footer || '';
          $('pColor').value = t.color || '#8b5cf6';
          $('pAuthor').value = t.author_name || '';
          $('pImg').value = t.image_url || '';
          $('pThumb').value = t.thumbnail_url || '';
          renderBtns(t.buttons || []); toast('เติมเทมเพลต ' + t.name);
        };
      }
      applyPanel(data.panel || {});
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  async function loadChannels(silent) {
    try {
      const d = await api('/api/admin/guild/channels');
      channels = d.channels || [];
      $('gChan').innerHTML = '<option value="">-- เลือกห้อง --</option>' + channels.map((c) => `<option value="${c.id}" data-name="${esc(c.name)}" data-guild="${esc(d.guild_id || '')}">#${esc(c.name)}</option>`).join('');
      $('mChan').innerHTML = '<option value=""># ห้อง...</option>' + channels.map((c) => `<option value="${c.id}">#${esc(c.name)}</option>`).join('') + '<option value="__manual">กรอก ID เอง...</option>';
      if (!silent) toast(`โหลดห้องแล้ว ${channels.length} ห้อง`);
    } catch (e) { toast(errMsg(e), 'err'); }
  }
  async function loadMembers() {
    try {
      const d = await api('/api/admin/guild/members');
      members = d.members || [];
      $('mMember').innerHTML = '<option value="">@ ผู้ใช้...</option>' + members.map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join('');
    } catch {}
  }
  async function loadChMessages(chId) {
    $('chMsgs').innerHTML = '<div class="sub">กำลังโหลด...</div>';
    try {
      const d = await api('/api/admin/guild/messages?channel_id=' + encodeURIComponent(chId));
      const list = d.messages || [];
      $('chMsgs').innerHTML = list.length ? list.map((m) => `<div class="panel-item" data-mid="${esc(m.id)}"><div class="truncate" style="font-weight:600;font-size:12px">${esc(m.title || m.content || '(ไม่มีข้อความ)')}</div><span class="sub">${fmtTs(m.timestamp)}</span></div>`).join('') : '<div class="sub">ไม่พบข้อความบอทในห้องนี้</div>';
      $('btnNewHere').disabled = false;
    } catch (e) { $('chMsgs').innerHTML = `<div class="sub">${esc(errMsg(e))}</div>`; }
  }
  async function focusMsg(chId, mid) {
    try {
      const d = await api('/api/admin/panel/discover', { method: 'POST', body: JSON.stringify({ channel_id: chId, message_id: mid }) });
      $('pChan').value = chId; $('pMsg').value = d.message_id || ''; $('pContent').value = d.content || '';
      $('pTitle').value = d.title || ''; $('pDesc').value = d.description || ''; $('pFooter').value = d.footer || '';
      $('pColor').value = d.color || ''; $('pAuthor').value = d.author_name || ''; $('pImg').value = d.image_url || ''; $('pThumb').value = d.thumbnail_url || '';
      const match = panels.find((p) => p.channel_id === chId && p.message_id === d.message_id);
      curPanelId = match ? match.id : null;
      $('pName').value = match ? match.name : (d.channel_name || ('panel-' + chId));
      const full = match ? (await api('/api/admin/panel?id=' + encodeURIComponent(match.id))).panel : null;
      renderBtns(full?.buttons || []);
      $('btnPDel').disabled = !curPanelId; $('btnPDup').disabled = !curPanelId;
      renderPanelList(); updateTarget(); toast('ดึงข้อความแล้ว');
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  function renderTextPreview() {
    const s = ($('tContent').value || '').replace(/\{game\}/g, 'Special Force GO').replace(/\{key\}/g, 'YORU-16FC-89BF-D15E').replace(/\{plan\}/g, '7d').replace(/\{origin\}/g, location.origin).replace(/\{reason\}/g, 'โดยแอดมิน');
    $('tPreview').innerHTML = mdHtml(s);
  }
  function selectText(key) {
    const def = textDefs.find((t) => t.key === key); if (!def) return;
    curTextKey = key;
    $('tLabel').textContent = def.label; $('tDesc').textContent = def.desc || '';
    $('tContent').value = def.content || ''; $('tContent').disabled = false;
    $('btnTSave').disabled = false; $('btnTReset').disabled = !def.custom;
    $('tVars').innerHTML = (def.vars || []).map((v) => `<button type="button" class="chip mono" style="padding:2px 8px;font-size:11px" data-tvar="${esc(v)}">${esc(v)}</button>`).join('');
    $('tVars').onclick = (e) => { const b = e.target.closest('[data-tvar]'); if (b) { insertAt($('tContent'), b.dataset.tvar); renderTextPreview(); } };
    const pre = def.presets || [];
    $('tPresets').innerHTML = pre.map((p, i) => `<div class="tpl-card" data-tpi="${i}"><div style="font-weight:600;font-size:11.5px">${esc(p.name)}</div><span class="sub truncate">${esc(p.content.slice(0, 80))}</span></div>`).join('');
    $('tPresets').onclick = (e) => { const c = e.target.closest('[data-tpi]'); if (!c) return; $('tContent').value = pre[Number(c.dataset.tpi)].content; renderTextPreview(); };
    $('tMsg').textContent = def.custom ? 'แก้ไขล่าสุด ' + fmtTs(def.updated_at) : 'ใช้ค่าเริ่มต้น';
    renderTextPreview();
    $('tList').innerHTML = textDefs.map((t) => `<div class="panel-item${t.key === curTextKey ? ' active' : ''}" data-tk="${esc(t.key)}"><div style="font-weight:600;font-size:12px">${esc(t.label)}</div><span class="sub">${t.custom ? 'แก้ไขแล้ว' : 'ค่าเริ่มต้น'}</span></div>`).join('');
    $('tList').onclick = (e) => { const it = e.target.closest('[data-tk]'); if (it) selectText(it.dataset.tk); };
  }
  async function loadTexts(pick) {
    try {
      const d = await api('/api/admin/texts');
      textDefs = d.texts || [];
      const k = pick || curTextKey || textDefs[0]?.key;
      if (k) selectText(k);
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  function updateAiKeyBadge(has, masked) {
    const b = $('aiKeyBadge'), h = $('aiKeyHint');
    if (b) {
      b.className = 'badge ' + (has ? 'ok' : 'warn');
      b.textContent = has ? ('API Key: ' + (masked || 'บันทึกแล้ว')) : 'ยังไม่ได้ใส่ API Key';
    }
    if (h) h.textContent = has ? `(ปัจจุบัน: ${masked || 'บันทึกแล้ว'})` : '';
  }
  let aiMemories = [];
  function openAiMemModal(m) {
    modal.open({
      title: m.discord_id ? 'แก้โน้ตความจำลูกค้า' : 'เพิ่มโน้ตความจำลูกค้าให้ AI',
      body: `<div class="stack" style="gap:10px">
        <div class="two-col">
          <label class="field"><span>Discord ID ลูกค้า</span><input id="__amDid" class="mono" value="${esc(m.discord_id || '')}" ${m.discord_id ? 'readonly' : ''} placeholder="ตัวเลข 17-20 หลัก" /></label>
          <label class="field"><span>ชื่อเล่น / ชื่อลูกค้า</span><input id="__amName" value="${esc(m.display_name || '')}" placeholder="เช่น พี่บอส / DAYYONG" /></label>
        </div>
        <label class="field"><span>สิ่งที่อยากให้ AI จำเกี่ยวกับคนนี้</span><textarea id="__amNote" rows="4" placeholder="เช่น ลูกค้า VIP ประจำ, เล่น ShootingPoint iOS บน iPhone 15 Pro, ชอบแพ็กเกจ 7 วัน">${esc(m.memory_summary || '')}</textarea></label>
      </div>`,
      foot: '<button type="button" class="btn ghost" data-mclose="1">ยกเลิก</button><button type="button" class="btn primary" id="__amSave">บันทึกความจำ</button>',
      onMount: ({ body, foot, close }) => {
        foot.querySelector('#__amSave').onclick = async () => {
          try {
            await api('/api/admin/ai-memories/save', {
              method: 'POST',
              body: JSON.stringify({
                discord_id: body.querySelector('#__amDid').value.trim(),
                display_name: body.querySelector('#__amName').value.trim(),
                memory_summary: body.querySelector('#__amNote').value.trim()
              })
            });
            close(); toast('บันทึกความจำลูกค้าแล้ว'); loadAiMemories(false);
          } catch (e) { toast(errMsg(e), 'err'); }
        };
      }
    });
  }
  async function loadAiMemories(notify = false) {
    try {
      const d = await api('/api/admin/ai-memories');
      aiMemories = d.memories || [];
      $('aiMemBody').innerHTML = aiMemories.length ? aiMemories.map((m) => `<tr>
        <td><strong>${esc(m.display_name || 'ไม่ระบุชื่อ')}</strong><span class="sub mono">${esc(m.discord_id)}</span></td>
        <td class="mono">${m.interactions} ครั้ง<span class="sub">แชท ${m.msg_count} ข้อความ</span></td>
        <td style="white-space:pre-wrap;font-size:12px;max-width:300px">${esc(m.memory_summary || '-')}</td>
        <td class="sub">${m.last_seen_at ? fmtTs(m.last_seen_at) : '-'}</td>
        <td><div class="row" style="gap:4px">
          <button type="button" class="btn xs" data-aim-ed="${esc(m.discord_id)}">แก้โน้ต</button>
          <button type="button" class="btn danger ghost xs" data-aim-clr="${esc(m.discord_id)}">ล้าง</button>
        </div></td>
      </tr>`).join('') : '<tr><td colspan="5" class="empty">-- ยังไม่มีประวัติลูกค้าที่คุยกับ AI --</td></tr>';
      if (notify) toast('รีเฟรชความจำลูกค้าแล้ว');
    } catch (e) { if (notify) toast(errMsg(e), 'err'); }
  }
  async function loadAiConfig() {
    try {
      const d = await api('/api/admin/ai-config');
      const c = d.config || {};
      $('aiEnabled').checked = c.enabled !== false;
      $('aiSelfBind').checked = c.allow_self_bind !== false;
      $('aiBaseUrl').value = c.base_url || 'https://opencode.ai/zen/v1';
      $('aiModel').value = c.model || 'deepseek-v4.1-flash-free';
      $('aiMaxTok').value = c.max_tokens || 550;
      $('aiMemTurns').value = c.memory_turns ?? 12;
      $('aiSysPrompt').value = c.system_prompt || '';
      $('aiFaq').value = c.faq || '';
      updateAiKeyBadge(!!c.has_api_key, c.api_key_masked || '');
      loadAiMemories(false);
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  App.registerView('discord', { load: () => { mount(); return loadPanel(); } });
})();
