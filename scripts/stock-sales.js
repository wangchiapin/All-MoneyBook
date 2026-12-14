    /* ====== 股票賣出分頁｜stockSales / salesHistory 相關函式 ======
       此檔案從 stock.js 拆分出來（架構重構 Phase 3），沿用 stock.js 頂部宣告的
       全域狀態變數（stocks / customAccounts / dcaRows / yfDetail ... 等），
       靠瀏覽器對 classic <script> 標籤的共用全域作用域運作，
       不需要 import/export，index.html 只要確保這個檔案在 stock.js 之前或之後載入皆可
       （所有呼叫都發生在 window.onload 之後，屆時所有 <script> 都已執行完畢）。 ====== */


    /* ====== 渲染每日買賣紀錄小計表 (自動偵測多年份與月份格式，不顯示年份) ====== */
    function renderSalesSummaryTable(thead, tbody) {
      const monthNames = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];

      const yearSet = new Set(['115']);
      stockSales.forEach(r => {
        let dStr = String(r.date || '').trim();
        if (dStr.length >= 5) {
          let yrPart = dStr.length === 7 ? dStr.slice(0, 3) : (dStr.length === 6 ? dStr.slice(0, 2) : dStr.slice(0, 2));
          if (yrPart) yearSet.add(yrPart);
        }
      });
      salesHistory.forEach(h => {
        if (h.year) yearSet.add(String(h.year));
      });

      const sortedYears = Array.from(yearSet).sort((a, b) => parseInt(b) - parseInt(a));
      if (!sortedYears.includes(selectedSummaryYear)) {
        selectedSummaryYear = sortedYears[0] || '115';
      }

      const yrSel = document.getElementById('summaryYearSelect');
      if (yrSel) {
        yrSel.innerHTML = sortedYears.map(yr => `<option value="${esc(yr)}" ${yr === selectedSummaryYear ? 'selected' : ''}>${yr}年</option>`).join('');
      }

      const monthData = Array.from({length: 12}, () => new Map());

      stockSales.forEach(r => {
        let dStr = String(r.date || '').trim();
        if (dStr.length >= 5) {
          let yrPart = '';
          let mPart = '';
          let dayPart = '';

          if (dStr.length === 7) {
            yrPart = dStr.slice(0, 3);
            mPart = dStr.slice(3, 5);
            dayPart = dStr.slice(5, 7);
          } else if (dStr.length === 6) {
            yrPart = dStr.slice(0, 2);
            mPart = dStr.slice(2, 4);
            dayPart = dStr.slice(4, 6);
          } else if (dStr.length === 5) {
            yrPart = dStr.slice(0, 2);
            mPart = '0' + dStr.slice(2, 3);
            dayPart = dStr.slice(3, 5);
          }

          if (yrPart === selectedSummaryYear) {
            let mNum = parseInt(mPart);
            if (!isNaN(mNum) && mNum >= 1 && mNum <= 12) {
              let dayKey = `${mNum}/${parseInt(dayPart)}`;
              let amt = Number(r.spread) || 0;
              if (monthData[mNum - 1].has(dayKey)) {
                monthData[mNum - 1].set(dayKey, monthData[mNum - 1].get(dayKey) + amt);
              } else {
                monthData[mNum - 1].set(dayKey, amt);
              }
            }
          }
        }
      });

      const monthArrays = monthData.map(map => {
        let arr = [];
        for (let [dayStr, amount] of map.entries()) {
          arr.push({ dayStr, amount });
        }
        return arr;
      });

      let maxRows = Math.max(...monthArrays.map(arr => arr.length), 1);

      let headHtml = `<tr>`;
      monthNames.forEach((m, idx) => {
        const bgHead = idx % 2 === 0 ? 'background:#eef0e6; color:#5c5445;' : 'background:#f4ecd4; color:#6e5439;';
        headHtml += `<th colspan="2" style="${bgHead} font-size:0.95rem; text-align:center;">${selectedSummaryYear}年 ${m}</th>`;
      });
      headHtml += `</tr><tr>`;
      monthNames.forEach((m, idx) => {
        const bgSub = idx % 2 === 0 ? 'background:#fdfbf7; color:#5c5445;' : 'background:#f4ecd4; color:#6e5439;';
        headHtml += `<th style="${bgSub} width:75px;">日期</th><th style="${bgSub} width:85px;">金額</th>`;
      });
      headHtml += `</tr>`;
      thead.innerHTML = headHtml;

      let rowsHtml = '';
      for (let r = 0; r < maxRows; r++) {
        rowsHtml += `<tr>`;
        monthArrays.forEach((arr, mIdx) => {
          const item = arr[r] || { dayStr: '', amount: '' };
          const cellBg = mIdx % 2 === 0 ? 'background:#fdfbf7;' : 'background:#ffffff;';
          const amtVal = item.amount !== '' && item.amount !== undefined ? item.amount : '';
          const isPos = Number(amtVal) >= 0;
          const amtColor = amtVal !== '' ? (isPos ? 'color:var(--up-red); font-weight:700;' : 'color:var(--down-green); font-weight:700;') : '';

          rowsHtml += `
            <td style="${cellBg} font-family:monospace;">${esc(item.dayStr)}</td>
            <td style="${cellBg} font-family:monospace; ${amtColor}">${amtVal !== '' ? (isPos ? '+' : '') + formatNum(amtVal, 0) : ''}</td>
          `;
        });
        rowsHtml += `</tr>`;
      }

      // 小計 row
      rowsHtml += `<tr style="background:#ece7dc; font-weight:700;">`;
      const monthSums = monthArrays.map(arr => arr.reduce((s, it) => s + (Number(it.amount) || 0), 0));
      monthNames.forEach((m, idx) => {
        const sVal = monthSums[idx];
        const isPos = sVal >= 0;
        rowsHtml += `
          <td style="border-top:2px solid #ddd5c4;">小計</td>
          <td class="font-mono" style="border-top:2px solid #ddd5c4; color:${isPos ? 'var(--up-red)' : 'var(--down-green)'};">${isPos ? '+' : ''}$${formatNum(sVal, 0)}</td>
        `;
      });
      rowsHtml += `</tr>`;

      // 總計 row
      const grandTotal = monthSums.reduce((s, v) => s + v, 0);
      rowsHtml += `<tr style="background:#ece6d9; font-weight:800; font-size:0.95rem;">`;
      rowsHtml += `<td colspan="2">總計</td>`;
      rowsHtml += `<td colspan="22" class="font-mono" style="text-align:left; padding-left:16px; color:${grandTotal >= 0 ? 'var(--up-red)' : 'var(--down-green)'};">${grandTotal >= 0 ? '+' : ''}$${formatNum(grandTotal, 0)}</td>`;
      rowsHtml += `</tr>`;

      // 當沖損益 row
      const dayTradeSums = monthData.map((map, mIdx) => {
        let sum = 0;
        stockSales.forEach(r => {
          let dStr = String(r.date || '').trim();
          if (r.status === '當沖' && dStr.startsWith(selectedSummaryYear)) {
            let mPart = dStr.length === 7 ? dStr.slice(3, 5) : (dStr.length === 6 ? dStr.slice(2, 4) : '0' + dStr.slice(2, 3));
            if (parseInt(mPart) === (mIdx + 1)) {
              sum += Number(r.spread) || 0;
            }
          }
        });
        return sum;
      });

      rowsHtml += `<tr style="background:#f4ecd4; font-weight:700;">`;
      monthNames.forEach((m, idx) => {
        const dtVal = dayTradeSums[idx];
        const isPos = dtVal >= 0;
        rowsHtml += `
          <td>當沖損益</td>
          <td class="font-mono" style="color:${isPos ? 'var(--up-red)' : 'var(--down-green)'};">${isPos ? '+' : ''}$${formatNum(dtVal, 0)}</td>
        `;
      });
      rowsHtml += `</tr>`;

      tbody.innerHTML = rowsHtml;
      renderSummary();
    }

    /* ====== 渲染歷年紀錄表格 (自動帶入統計 + 保持可手動修改) ====== */
    function renderSalesHistoryTable(thead, tbody) {
      thead.innerHTML = `
        <tr>
          <th style="width: 100px;">年份</th>
          <th style="width: 200px;">總成本 ($)</th>
          <th style="width: 200px;">總賣出 ($)</th>
          <th style="width: 180px;">價差 ($)</th>
          <th style="width: 120px;">報酬率</th>
          <th style="width: 80px;">操作</th>
        </tr>
      `;

      let yearMap = new Map();

      // 1. 先放入既有紀錄：114年(含)以前一律視為手動固定；115年(含)以後只有使用者明確編輯過 (isManual===true) 才鎖定
      salesHistory.forEach(h => {
        const yr = String(h.year);
        const forceManual = parseInt(yr) <= 114;
        const manual = forceManual || h.isManual === true;
        yearMap.set(yr, {
          year: yr,
          totalCost: Number(h.totalCost) || 0,
          totalSell: Number(h.totalSell) || 0,
          spread: Number(h.spread) || 0,
          returnRate: Number(h.returnRate) || 0,
          isManual: manual
        });
      });

      // 2. 115年(含)以後，尚未被手動鎖定的年份，一律從「股票賣出明細」自動加總 (每次重新計算)
      let autoTotals = new Map();
      stockSales.forEach(r => {
        let dStr = String(r.date || '').trim();
        if (dStr.length < 5) return;
        let yrPart = dStr.length === 7 ? dStr.slice(0, 3) : (dStr.length === 6 ? dStr.slice(0, 2) : dStr.slice(0, 2));
        if (parseInt(yrPart) < 115) return;
        if (!autoTotals.has(yrPart)) {
          autoTotals.set(yrPart, { totalCost: 0, totalSell: 0, spread: 0 });
        }
        const t = autoTotals.get(yrPart);
        t.totalCost += Number(r.cost) || 0;
        t.totalSell += Number(r.sellAmt) || 0;
        t.spread += Number(r.spread) || 0;
      });

      autoTotals.forEach((t, yr) => {
        const existing = yearMap.get(yr);
        if (existing && existing.isManual) return;
        yearMap.set(yr, {
          year: yr,
          totalCost: t.totalCost,
          totalSell: t.totalSell,
          spread: t.spread,
          returnRate: t.totalCost > 0 ? t.spread / t.totalCost : 0,
          isManual: false
        });
      });

      salesHistory = Array.from(yearMap.values()).sort((a, b) => parseInt(b.year) - parseInt(a.year));

      let rowsHtml = salesHistory.map((h, hIdx) => {
        const isPos = (Number(h.spread) || 0) >= 0;
        const retStr = h.returnRate !== undefined && !isNaN(h.returnRate) ? (h.returnRate * 100).toFixed(2) + '%' : '0.00%';
        const canToggleLock = parseInt(h.year) >= 115; // 114年以前一律手動固定，不可切換
        const lockBtn = canToggleLock
          ? `<button class="btn-del" title="${h.isManual ? '目前手動鎖定，點擊恢復自動加總' : '目前自動加總中，點擊改為手動鎖定'}" onclick="toggleHistoryLock(${hIdx})" style="margin-right:4px;">${h.isManual ? '🔒' : '🔓'}</button>`
          : `<span title="114年以前一律手動固定" style="margin-right:4px; opacity:0.5;">🔒</span>`;
        return `
          <tr>
            <td class="editable-col"><input type="text" class="cell-input font-bold" data-hist-idx="${hIdx}" data-col="0" value="${esc(h.year || '')}" onfocus="this.select()" onkeydown="handleHistoryKey(event, ${hIdx}, 0)" onchange="updateHistoryRow(${hIdx}, 'year', this.value)" /></td>
            <td class="editable-col"><input type="number" step="any" class="cell-input font-mono" data-hist-idx="${hIdx}" data-col="1" value="${esc(h.totalCost !== undefined ? h.totalCost : '')}" onfocus="this.select()" onkeydown="handleHistoryKey(event, ${hIdx}, 1)" onchange="updateHistoryRow(${hIdx}, 'totalCost', this.value)" /></td>
            <td class="editable-col"><input type="number" step="any" class="cell-input font-mono" data-hist-idx="${hIdx}" data-col="2" value="${esc(h.totalSell !== undefined ? h.totalSell : '')}" onfocus="this.select()" onkeydown="handleHistoryKey(event, ${hIdx}, 2)" onchange="updateHistoryRow(${hIdx}, 'totalSell', this.value)" /></td>
            <td class="font-mono" style="font-weight:700; color:${isPos ? 'var(--up-red)' : 'var(--down-green)'};">${isPos ? '+' : ''}$${formatNum(h.spread, 0)}</td>
            <td class="font-mono" style="color:${isPos ? 'var(--up-red)' : 'var(--down-green)'};">${esc(retStr)}</td>
            <td style="white-space:nowrap;">
              ${lockBtn}<button class="btn-del" title="刪除" onclick="deleteHistoryRow(${hIdx})">✕</button>
            </td>
          </tr>
        `;
      }).join('');

      tbody.innerHTML = rowsHtml;
      renderSummary();
    }

    // 115年(含)以後的列，總成本/總賣出欄位不再因為「編輯過」就被隱性鎖定 — 只有透過這個
    // 明確的鎖頭按鈕，使用者才會把某一年切成手動固定，否則永遠跟著「股票賣出明細」自動加總。
    function toggleHistoryLock(index) {
      recordSnapshot();
      if (!salesHistory[index]) return;
      if (parseInt(salesHistory[index].year) < 115) return; // 114年以前不可切換
      salesHistory[index].isManual = !salesHistory[index].isManual;
      saveToStorage();
      renderTable();
    }

    function updateHistoryRow(index, field, value) {
      recordSnapshot();
      if (!salesHistory[index]) return;
      if (field === 'year') {
        salesHistory[index].year = value;
      } else {
        // 手動輸入總成本/總賣出時，只有 115年(含)以後才需要使用者用鎖頭按鈕明確鎖定；
        // 這裡不再自動幫使用者上鎖，避免「不小心點進去改一下」就永久脫離自動加總。
        salesHistory[index][field] = parseFloat(value) || 0;
        salesHistory[index].spread = Number(salesHistory[index].totalSell) - Number(salesHistory[index].totalCost);
        if (Number(salesHistory[index].totalCost) > 0) {
          salesHistory[index].returnRate = salesHistory[index].spread / Number(salesHistory[index].totalCost);
        } else {
          salesHistory[index].returnRate = 0;
        }
      }
      saveToStorage();
      renderTable();
    }

    function handleHistoryKey(e, rowIndex, colIndex) {
      if (e.isComposing || e.keyCode === 229) return; // 輸入法組字中不攔截方向鍵
      const cols = [0, 1, 2];
      const currentIdxInCols = cols.indexOf(colIndex);
      const el = e.target;
      const isTextField = el.type === 'text';
      const jumpTo = (r, c) => {
        const selector = `[data-hist-idx="${r}"][data-col="${c}"]`;
        const targetEl = document.querySelector(selector);
        if (targetEl) {
          targetEl.focus();
          requestAnimationFrame(() => {
            if (document.activeElement !== targetEl) {
              setTimeout(() => {
                const stillThere = document.querySelector(selector);
                if (stillThere) stillThere.focus();
              }, 60);
            }
          });
        }
      };
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        if (currentIdxInCols < cols.length - 1) {
          jumpTo(rowIndex, cols[currentIdxInCols + 1]);
        } else if (rowIndex < salesHistory.length - 1) {
          jumpTo(rowIndex + 1, cols[0]);
        }
      } else if (e.key === 'ArrowRight') {
        if (isTextField && el.selectionStart !== null && el.selectionEnd !== el.value.length) return;
        if (currentIdxInCols < cols.length - 1) { e.preventDefault(); jumpTo(rowIndex, cols[currentIdxInCols + 1]); }
      } else if (e.key === 'ArrowLeft') {
        if (isTextField && el.selectionStart !== null && el.selectionStart !== 0) return;
        if (currentIdxInCols > 0) { e.preventDefault(); jumpTo(rowIndex, cols[currentIdxInCols - 1]); }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (rowIndex < salesHistory.length - 1) jumpTo(rowIndex + 1, cols[currentIdxInCols]);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (rowIndex > 0) jumpTo(rowIndex - 1, cols[currentIdxInCols]);
      }
    }

    function deleteHistoryRow(index) {
      if (confirm('確定要刪除這筆歷年紀錄嗎？')) {
        recordSnapshot();
        salesHistory.splice(index, 1);
        saveToStorage();
        renderTable();
      }
    }

    function addSaleHistoryRow() {
      recordSnapshot();
      salesHistory.push({
        year: String(new Date().getFullYear() - 1911),
        totalCost: 0,
        totalSell: 0,
        spread: 0,
        returnRate: 0,
        isManual: true
      });
      saveToStorage();
      renderTable();
    }

    /* ====== 股票賣出明細即時計算與強健鍵盤導航 (支援 Enter、Tab、方向鍵移動) ====== */
    // 這筆賣出是哪個證券帳戶；舊紀錄沒存的，有「從持股扣掉」資料就用那個，否則是 ''（未標示）
    function saleAccount(r) {
      if (r.account !== undefined) return r.account || '';
      return (r.fifo && r.fifo.account) || '';
    }

    function saleAccountNames() {
      return Array.from(new Set([...getAllAccounts(), ...stockSales.map(saleAccount).filter(Boolean)]));
    }

    function saleAccountOptions(chosen) {
      return ['', ...saleAccountNames()].map(a =>
        `<option value="${esc(a)}" ${a === chosen ? 'selected' : ''}>${a ? esc(a) : '未標示'}</option>`).join('');
    }

    function updateSaleRow(index, field, value) {
      recordSnapshot();
      const r = stockSales[index];
      if (!r) return;

      if (field === 'date' || field === 'name' || field === 'status' || field === 'account') {
        r[field] = value;
      } else {
        r[field] = value === '' ? '' : (parseFloat(value) || 0);
      }

      // 成本 = 股數*買進價格+買進手續費；賣出 = 股數*賣出價格+賣出手續費+交易稅 (自動計算，直接改成本/賣出金額則尊重手動輸入)
      if (field === 'shares' || field === 'buyPrice' || field === 'buyFee') {
        const shares = Number(r.shares) || 0;
        const buyPrice = Number(r.buyPrice) || 0;
        const buyFee = Number(r.buyFee) || 0;
        r.cost = shares * buyPrice + buyFee;
      }
      if (field === 'shares' || field === 'sellPrice' || field === 'sellFee' || field === 'tax') {
        const shares = Number(r.shares) || 0;
        const sellPrice = Number(r.sellPrice) || 0;
        const sellFee = Number(r.sellFee) || 0;
        const tax = Number(r.tax) || 0;
        r.sellAmt = shares * sellPrice - sellFee - tax;
      }

      if (Number(r.cost) > 0 && Number(r.sellAmt) > 0) {
        r.spread = Number(r.sellAmt) - Number(r.cost);
        r.returnRate = r.spread / Number(r.cost);
      }

      if (field === 'date') {
        yfAutoSortByDate(stockSales, 'date');
      }

      recalcSalesDayTotals();

      saveToStorage();
      renderTable();
    }

    /* ====== 依日期重新計算「當日共計」(所有相同日期的列一起加總) ====== */
    function recalcSalesDayTotals() {
      const groups = {};
      stockSales.forEach(r => {
        if (!r.date) return;
        if (!groups[r.date]) groups[r.date] = [];
        groups[r.date].push(r);
      });
      Object.values(groups).forEach(group => {
        const daySum = group.reduce((s, it) => s + (Number(it.spread) || 0), 0);
        group.forEach(it => it.dayTotal = daySum);
      });
    }

    function handleSaleKey(e, rowIndex, colIndex) {
      // 中文/注音等輸入法組字中，方向鍵是用來選字，不能被攔截去跳格，否則會導致焦點行為錯亂
      if (e.isComposing || e.keyCode === 229) return;

      const cols = [0, 13, 1, 2, 3, 4, 5, 6, 9, 10, 11, 12]; // 可編輯欄位索引 (13 證券帳戶、12 狀態下拉選單)
      let currentIdxInCols = cols.indexOf(colIndex);
      const el = e.target;
      const isTextField = el.type === 'text';

      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        if (currentIdxInCols < cols.length - 1) {
          focusCellSafely(`[data-sale-idx="${rowIndex}"][data-col="${cols[currentIdxInCols + 1]}"]`);
        } else {
          // 有篩選時，跳到下一筆「看得到的」列；日期欄被合併時改停在證券帳戶欄
          const shown = Array.from(document.querySelectorAll('#stockTableBody [data-sale-idx][data-col="1"]')).map(x => Number(x.dataset.saleIdx));
          const next = shown[shown.indexOf(rowIndex) + 1];
          if (next !== undefined) {
            const hasDate = document.querySelector(`[data-sale-idx="${next}"][data-col="0"]`);
            focusCellSafely(`[data-sale-idx="${next}"][data-col="${hasDate ? 0 : 13}"]`);
          } else if (rowIndex === stockSales.length - 1) {
            addStockSaleRow();
          }
        }
      } else if (e.key === 'ArrowRight') {
        // 文字欄位游標不在最尾端時，讓瀏覽器正常移動游標，不要跳格
        if (isTextField && el.selectionStart !== null && el.selectionEnd !== el.value.length) return;
        if (currentIdxInCols < cols.length - 1) {
          e.preventDefault();
          focusCellSafely(`[data-sale-idx="${rowIndex}"][data-col="${cols[currentIdxInCols + 1]}"]`);
        }
      } else if (e.key === 'ArrowLeft') {
        // 文字欄位游標不在最前端時，讓瀏覽器正常移動游標，不要跳格
        if (isTextField && el.selectionStart !== null && el.selectionStart !== 0) return;
        if (currentIdxInCols > 0) {
          e.preventDefault();
          focusCellSafely(`[data-sale-idx="${rowIndex}"][data-col="${cols[currentIdxInCols - 1]}"]`);
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        focusNextExistingSaleCell(rowIndex, cols[currentIdxInCols], 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (rowIndex > 0) {
          focusNextExistingSaleCell(rowIndex, cols[currentIdxInCols], -1);
        }
      }
    }

    // 日期／賣出價格／賣出手續費／交易稅／狀態這幾欄在合併儲存格時，被合併吃掉的列
    // 不會有對應的 input，往上/下移動時直接找下一個「真的存在」的格子，跳過中間被合併的列，
    // 而不是卡住不動。
    function focusNextExistingSaleCell(rowIndex, colIndex, direction) {
      const cells = document.querySelectorAll(`[data-col="${colIndex}"][data-sale-idx]`);
      const indices = Array.from(cells)
        .map(el => Number(el.getAttribute('data-sale-idx')))
        .filter(n => !isNaN(n))
        .sort((a, b) => a - b);
      const target = direction > 0
        ? indices.find(i => i > rowIndex)
        : indices.slice().reverse().find(i => i < rowIndex);
      if (target !== undefined) {
        focusCellSafely(`[data-sale-idx="${target}"][data-col="${colIndex}"]`);
      }
    }

    // 保險用的安全跳格函式：立即嘗試 focus；若因瀏覽器內部狀態（例如輸入法組字剛結束）
    // 導致這次 focus 沒有生效，會在短暫延遲後再嘗試一次，避免焦點整個掉到頁面外、卡住不動。
    function focusCellSafely(selector) {
      const el = document.querySelector(selector);
      if (!el) return;
      el.focus();
      requestAnimationFrame(() => {
        if (document.activeElement !== el) {
          setTimeout(() => {
            const stillThere = document.querySelector(selector);
            if (stillThere) stillThere.focus();
          }, 60);
        }
      });
    }

    /* ====== 彈窗式新增賣出紀錄 ======
       與表格內「新增賣出紀錄列」並存。欄位與計算規則完全比照 updateSaleRow：
       成本 = 股數*買進價格 + 買進手續費；賣出 = 股數*賣出價格 - 賣出手續費 - 交易稅；
       直接改成本/賣出金額則尊重手動輸入；成本與賣出皆 > 0 才算價差與報酬率。
       儲存時沿用同一套流程：依日期排序、重算當日共計、存檔、重繪。 */
    const SALE_MODAL_FIELDS = {
      date: 'saleModalDate', name: 'saleModalName', account: 'saleModalAccount', shares: 'saleModalShares', status: 'saleModalStatus',
      buyPrice: 'saleModalBuyPrice', sellPrice: 'saleModalSellPrice',
      buyFee: 'saleModalBuyFee', sellFee: 'saleModalSellFee', tax: 'saleModalTax',
      cost: 'saleModalCost', sellAmt: 'saleModalSellAmt', note: 'saleModalNote'
    };
    // Enter 依序跳下一格（比照表格的鍵盤操作）；最後一格跳到備註
    const SALE_MODAL_ORDER = ['date', 'name', 'account', 'shares', 'status', 'buyPrice', 'sellPrice', 'buyFee', 'sellFee', 'tax', 'cost', 'sellAmt', 'note'];

    function saleModalEl(field) {
      return document.getElementById(SALE_MODAL_FIELDS[field]);
    }

    // 數字欄位：空白維持空白，其餘 parseFloat（與 updateSaleRow 相同）
    function saleModalNum(field) {
      const v = saleModalEl(field).value;
      return v === '' ? '' : (parseFloat(v) || 0);
    }

    function openAddSaleModal() {
      if (isPageLocked('sales') || isPageLocked('sales_detail')) {
        showToast('此分頁已鎖定，請先解鎖', 'error');
        return;
      }
      saleModalEl('account').innerHTML = saleAccountOptions('');
      Object.keys(SALE_MODAL_FIELDS).forEach(f => {
        const el = saleModalEl(f);
        if (el) el.value = '';
      });
      // 日期預設帶入今天（民國年月日，例如 1151013），可自行修改
      const now = new Date();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      saleModalEl('date').value = String(now.getFullYear() - 1911) + mm + dd;
      const fifoCb = document.getElementById('saleModalFifo');
      if (fifoCb) fifoCb.checked = false; // 預設不勾：手動賣出照舊，不動持股
      saleModalCostManual = false;
      onSaleModalFifoToggle();
      updateSaleModalPreview();
      const modal = document.getElementById('addSaleModal');
      if (modal) modal.classList.add('open');
      setTimeout(() => saleModalEl('name').focus(), 50);
    }

    function closeAddSaleModal() {
      const modal = document.getElementById('addSaleModal');
      if (modal) modal.classList.remove('open');
    }

    function onSaleModalInput(field) {
      if (field === 'cost') saleModalCostManual = saleModalEl('cost').value !== '';
      if (field === 'shares' || field === 'buyPrice' || field === 'buyFee') saleModalCostManual = false;
      const shares = Number(saleModalEl('shares').value) || 0;
      if (field === 'shares' || field === 'buyPrice' || field === 'buyFee') {
        const buyPrice = Number(saleModalEl('buyPrice').value) || 0;
        const buyFee = Number(saleModalEl('buyFee').value) || 0;
        saleModalEl('cost').value = Math.round((shares * buyPrice + buyFee) * 1e6) / 1e6;
      }
      if (field === 'shares' || field === 'sellPrice' || field === 'sellFee' || field === 'tax') {
        const sellPrice = Number(saleModalEl('sellPrice').value) || 0;
        const sellFee = Number(saleModalEl('sellFee').value) || 0;
        const tax = Number(saleModalEl('tax').value) || 0;
        saleModalEl('sellAmt').value = Math.round((shares * sellPrice - sellFee - tax) * 1e6) / 1e6;
      }
      onSaleModalFifoRefresh();
      updateSaleModalPreview();
    }

    /* ====== 新增賣出：「同時從持股扣掉（先買先賣）」 ======
       勾了才會動持股；成本欄在「買進價格」空白時自動填先買先賣算出來的成本（可以再改），
       有填買進價格就照原本「股數×買進價格＋買進手續費」。 */
    let saleModalCostManual = false;

    function saleModalFifoOn() {
      const cb = document.getElementById('saleModalFifo');
      return !!(cb && cb.checked);
    }

    // 找出名稱相符、還有股數的持股（同一檔可能在好幾個證券帳戶）
    function saleModalHoldingChoices() {
      const n = sbNormName(saleModalEl('name').value);
      if (!n) return [];
      return stocks.filter(st => (Number(st.shares) || 0) > 0 && (sbNormName(st.name) === n || (st.code && String(st.code).trim() === n)));
    }

    function onSaleModalFifoToggle(fromName) {
      const on = saleModalFifoOn();
      const detail = document.getElementById('saleModalFifoDetail');
      if (detail) detail.classList.toggle('show', on);
      const sel = document.getElementById('saleModalHolding');
      if (sel && on) {
        const prev = sel.value;
        const choices = saleModalHoldingChoices();
        sel.innerHTML = choices.length
          ? choices.map(st => `<option value="${esc(String(st.id))}">${esc(st.account || '')}・${esc(st.name)}（${formatNum(st.shares, 0)} 股）</option>`).join('')
          : '<option value="">持股裡找不到這檔股票</option>';
        if (choices.some(st => String(st.id) === prev)) sel.value = prev;
      }
      if (!fromName || on) onSaleModalFifoRefresh();
    }

    function onSaleModalFifoRefresh() {
      const info = document.getElementById('saleModalFifoInfo');
      if (!saleModalFifoOn()) { if (info) info.textContent = ''; return; }
      const sel = document.getElementById('saleModalHolding');
      const h = sel && sel.value ? stocks.find(st => String(st.id) === sel.value) : null;
      const shares = Number(saleModalEl('shares').value) || 0;
      if (h) saleModalEl('account').value = h.account || ''; // 從持股扣掉：帳戶跟著那檔持股
      if (!h) { if (info) info.textContent = '請先填名稱，選要從哪一個帳戶的持股扣。'; return; }
      if (shares <= 0) { if (info) info.textContent = `${h.account}・${h.name} 目前 ${formatNum(h.shares, 0)} 股，填股數後會算出成本。`; return; }
      const r = fifoPreview(h, shares);
      const left = Math.max((Number(h.shares) || 0) - r.shares, 0);
      const buyPriceEmpty = saleModalEl('buyPrice').value === '';
      if (buyPriceEmpty && !saleModalCostManual) saleModalEl('cost').value = Math.round(r.cost);
      let msg = `會從「${h.account}・${h.name}」扣 ${formatNum(r.shares, 0)} 股（剩 ${formatNum(left, 0)} 股），先買先賣成本 $${formatNum(r.cost, 0)}`;
      if (r.parts.length > 1) msg += '（' + r.parts.map(p => `${p.kind === 'base' ? '第一批' : (p.kind === 'stockDiv' ? '配股' : p.date)} ${formatNum(p.shares, 0)} 股`).join('、') + '）';
      if (left === 0) msg += '。這檔會變成「已全數賣出」。';
      if (r.short > 0) msg += `\n⚠️ 持股只有 ${formatNum(h.shares, 0)} 股，比賣出的少 ${formatNum(r.short, 0)} 股，只會扣到 0。`;
      if (!buyPriceEmpty) msg += '\n（有填買進價格，成本欄照買進價格算）';
      if (info) info.innerText = msg;
      updateSaleModalPreview();
    }

    function updateSaleModalPreview() {
      const cost = Number(saleModalEl('cost').value) || 0;
      const sellAmt = Number(saleModalEl('sellAmt').value) || 0;
      const box = document.getElementById('saleModalPreview');
      if (!box) return;
      if (cost > 0 && sellAmt > 0) {
        const spread = sellAmt - cost;
        const rate = spread / cost;
        const isPos = spread >= 0;
        box.style.color = isPos ? 'var(--up-red)' : 'var(--down-green)';
        box.textContent = (isPos ? '+' : '') + '$' + formatNum(spread, 0) + ' ／ ' + (rate * 100).toFixed(2) + '%';
      } else {
        box.style.color = '';
        box.textContent = '-';
      }
    }

    function handleSaleModalKey(e) {
      if (e.isComposing || e.keyCode === 229) return; // 輸入法組字中不攔截
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const id = e.target.id;
      const cur = SALE_MODAL_ORDER.findIndex(f => SALE_MODAL_FIELDS[f] === id);
      if (cur >= 0 && cur < SALE_MODAL_ORDER.length - 1) {
        const next = saleModalEl(SALE_MODAL_ORDER[cur + 1]);
        if (next) { next.focus(); if (next.select) next.select(); }
      }
    }

    function submitAddSaleModal() {
      const date = saleModalEl('date').value.trim();
      const name = saleModalEl('name').value.trim();
      if (!date) { showToast('請輸入日期', 'error'); saleModalEl('date').focus(); return; }
      if (!name) { showToast('請輸入股票名稱', 'error'); saleModalEl('name').focus(); return; }
      const fifoOn = saleModalFifoOn();
      const fifoSel = document.getElementById('saleModalHolding');
      const fifoHolding = fifoOn && fifoSel && fifoSel.value ? stocks.find(st => String(st.id) === fifoSel.value) : null;
      if (fifoOn && !fifoHolding) { showToast('勾了「從持股扣掉」，請選要扣哪一個帳戶的持股', 'error'); return; }
      if (fifoOn && !(Number(saleModalEl('shares').value) > 0)) { showToast('請輸入股數', 'error'); saleModalEl('shares').focus(); return; }

      const row = {
        date,
        name,
        account: fifoHolding ? fifoHolding.account : saleModalEl('account').value,
        shares: saleModalNum('shares'),
        buyPrice: saleModalNum('buyPrice'),
        sellPrice: saleModalNum('sellPrice'),
        cost: saleModalNum('cost'),
        sellAmt: saleModalNum('sellAmt'),
        spread: 0,
        returnRate: 0,
        buyFee: saleModalNum('buyFee'),
        sellFee: saleModalNum('sellFee'),
        tax: saleModalNum('tax'),
        status: saleModalEl('status').value,
        dayTotal: null,
        note: saleModalEl('note').value,
        note2: ''
      };
      if (Number(row.cost) > 0 && Number(row.sellAmt) > 0) {
        row.spread = Number(row.sellAmt) - Number(row.cost);
        row.returnRate = row.spread / Number(row.cost);
      }

      recordSnapshot();
      let fifoMsg = '';
      if (fifoHolding) {
        const res = fifoSell(fifoHolding, Number(row.shares) || 0, row.sellPrice);
        row.fifo = { holdingId: fifoHolding.id, account: fifoHolding.account, shares: res.shares, cost: res.cost };
        fifoMsg = `，持股扣 ${formatNum(res.shares, 0)} 股`;
        if (res.short > 0) fifoMsg += `（持股不夠，少 ${formatNum(res.short, 0)} 股）`;
      }
      stockSales.push(row);
      yfAutoSortByDate(stockSales, 'date');
      recalcSalesDayTotals();
      saveToStorage();
      closeAddSaleModal();
      renderTabs();
      renderTable();
      showToast('已新增賣出紀錄：' + name + fifoMsg);
    }

    function addStockSaleRow() {
      recordSnapshot();
      // 查詢列有選帳戶時，新的一列直接帶那個帳戶
      const picked = sbQueryValue('salesQueryAccount');
      stockSales.push({
        date: '',
        name: '',
        account: picked === '__none' ? '' : picked,
        shares: '',
        buyPrice: '',
        sellPrice: '',
        cost: '',
        sellAmt: '',
        spread: 0,
        returnRate: 0,
        buyFee: '',
        sellFee: '',
        tax: '',
        status: '',
        dayTotal: null,
        note: '',
        note2: ''
      });
      saveToStorage();
      renderTable();
    }
