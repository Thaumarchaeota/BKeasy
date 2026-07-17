let accounts = {};
let annualFiles = [];
let allAccountList = [];
let postingCount = 3;
let activeType = null;
let submitAnimating = false;

const CHECK_ICON = '<svg class="btn-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SUCCESS_MIN_MS = 900;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function setBtnState(state) {
  const btn = document.getElementById("submit-btn");
  btn.classList.remove("btn-pending", "btn-success", "btn-error");
  if (state !== "idle") btn.classList.add(`btn-${state}`);
  if (state === "success") {
    btn.innerHTML = CHECK_ICON;
  } else if (state === "error") {
    btn.textContent = "✕";
  } else {
    btn.textContent = "记录";
  }
  submitAnimating = state !== "idle";
  if (state === "idle") {
    if (isAdvanced()) {
      let total = 0;
      document.querySelectorAll(".posting-amount").forEach((el) => {
        const v = parseFloat(el.value);
        if (!isNaN(v)) total += v;
      });
      btn.disabled = Math.abs(total) >= 0.001;
    } else {
      btn.disabled = false;
    }
  } else {
    btn.disabled = true;
  }
}

function resetSubmitBtn() {
  setBtnState("idle");
}

function clearSimpleForm(type) {
  modeState[type].amount = "";
  modeState[type].transaction_account = "";
  modeState[type].remark = "";
  if (activeType === type) {
    document.getElementById("amount").value = "";
    document.getElementById("transaction_account").value = "";
    document.getElementById("remark").value = "";
  }
}

const modeState = {
  expense: { account1: "", account2: "", amount: "", date: "", transaction_account: "", remark: "" },
  income: { account1: "", account2: "", amount: "", date: "", transaction_account: "", remark: "" },
  transfer: { account1: "", account2: "", amount: "", date: "", transaction_account: "", remark: "" },
  advanced: { target: "", postings: [], date: "", transaction_account: "", remark: "" },
};

const TYPE_CONFIG = {
  expense: {
    title: "支出",
    label1: "支出类型 (+)",
    label2: "资产/信贷账户 (-)",
    options1: () => accounts.expenses,
    options2: () => [...accounts.assets, ...accounts.liabilities],
  },
  income: {
    title: "收入",
    label1: "收入类型 (-)",
    label2: "资产账户 (+)",
    options1: () => accounts.income,
    options2: () => accounts.assets,
  },
  transfer: {
    title: "转账",
    label1: "发起账户 (-)",
    label2: "接收账户 (+)",
    options1: () => [...accounts.assets, ...accounts.liabilities],
    options2: () => [...accounts.assets, ...accounts.liabilities],
  },
  advanced: {
    title: "高级",
  },
};

function fillSelect(el, items, selected) {
  el.innerHTML = "";
  for (const name of items) {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    if (name === selected) opt.selected = true;
    el.appendChild(opt);
  }
}

function currentType() {
  return document.querySelector('input[name="type"]:checked').value;
}

function isAdvanced() {
  return currentType() === "advanced";
}

function updateTypeSlider() {
  const radios = document.querySelectorAll('input[name="type"]');
  const index = [...radios].findIndex((el) => el.checked);
  document.querySelector(".type-switch-slider").style.transform =
    `translateX(${index * 100}%)`;
}

function saveCurrentState() {
  const type = activeType;
  if (!type) return;
  const common = {
    date: document.getElementById("entry-date").value,
    transaction_account: document.getElementById("transaction_account").value,
    remark: document.getElementById("remark").value,
  };
  if (type === "advanced") {
    modeState.advanced = {
      ...common,
      target: document.getElementById("target").value,
      postings: [...document.querySelectorAll(".posting-row")].map((row) => ({
        account: row.querySelector(".posting-account").value,
        amount: row.querySelector(".posting-amount").value,
      })),
    };
  } else {
    modeState[type] = {
      ...common,
      account1: document.getElementById("account1").value,
      account2: document.getElementById("account2").value,
      amount: document.getElementById("amount").value,
    };
  }
}

function restoreCommon(state) {
  document.getElementById("entry-date").value = state.date || "";
  document.getElementById("transaction_account").value = state.transaction_account || "";
  document.getElementById("remark").value = state.remark || "";
}

function createPostingRow(index, data) {
  const row = document.createElement("div");
  row.className = "posting-row";
  row.dataset.index = index;

  const sel = document.createElement("select");
  sel.className = "posting-account";
  sel.required = true;
  fillSelect(sel, allAccountList, data?.account);

  const amt = document.createElement("input");
  amt.type = "number";
  amt.className = "posting-amount";
  amt.step = "0.01";
  amt.required = true;
  if (data?.amount) amt.value = data.amount;
  amt.addEventListener("input", updateBalance);

  const del = document.createElement("button");
  del.type = "button";
  del.className = "del-row";
  del.textContent = "×";
  del.title = "删除";
  del.setAttribute("aria-label", "删除");
  del.addEventListener("click", () => removeRow(row));

  row.appendChild(sel);
  row.appendChild(amt);
  row.appendChild(del);
  return row;
}

function renderPostingRowsFromData(postings) {
  postingCount = postings.length;
  const container = document.getElementById("postings");
  container.innerHTML = "";
  for (let i = 0; i < postings.length; i++) {
    container.appendChild(createPostingRow(i, postings[i]));
  }
  document.getElementById("add-row").disabled = postingCount >= 6;
  updateBalance();
}

function renderPostingRows(n) {
  renderPostingRowsFromData(Array.from({ length: n }, () => ({ account: "", amount: "" })));
}

function addRow() {
  if (postingCount >= 6) return;
  document.getElementById("postings").appendChild(createPostingRow(postingCount));
  postingCount += 1;
  document.getElementById("add-row").disabled = postingCount >= 6;
  updateBalance();
}

function removeRow(row) {
  if (postingCount <= 2) {
    alert("不能删除");
    return;
  }
  row.remove();
  postingCount -= 1;
  document.getElementById("add-row").disabled = postingCount >= 6;
  updateBalance();
}

function updateBalance() {
  let total = 0;
  document.querySelectorAll(".posting-amount").forEach((el) => {
    const v = parseFloat(el.value);
    if (!isNaN(v)) total += v;
  });
  const bal = document.getElementById("balance");
  bal.textContent = `合计: ${total.toFixed(2)} CNY`;
  const ok = Math.abs(total) < 0.001;
  bal.className = ok ? "ok" : "err";
  if (isAdvanced() && !submitAnimating) {
    document.getElementById("submit-btn").disabled = !ok;
  }
}

function setAdvancedRequired(on) {
  document.getElementById("target").required = on;
  document.querySelectorAll(".posting-account, .posting-amount").forEach((el) => {
    el.required = on;
  });
}

function restoreState(type) {
  const state = modeState[type];
  restoreCommon(state);

  if (type === "advanced") {
    fillSelect(
      document.getElementById("target"),
      annualFiles.map((f) => f.id),
      state.target || annualFiles[0]?.id
    );
    if (state.postings.length) {
      renderPostingRowsFromData(state.postings);
    } else {
      renderPostingRows(3);
    }
    return;
  }

  const cfg = TYPE_CONFIG[type];
  fillSelect(document.getElementById("account1"), cfg.options1(), state.account1);
  fillSelect(document.getElementById("account2"), cfg.options2(), state.account2);
  document.getElementById("amount").value = state.amount || "";
}

function switchType(type) {
  if (activeType !== null) saveCurrentState();

  const simple = document.getElementById("simple-form");
  const advanced = document.getElementById("advanced-panel");
  const amount = document.getElementById("amount");
  const submitBtn = document.getElementById("submit-btn");

  updateTypeSlider();

  if (type === "advanced") {
    simple.hidden = true;
    advanced.hidden = false;
    amount.required = false;
    document.getElementById("account1").required = false;
    document.getElementById("account2").required = false;
    setAdvancedRequired(true);
    document.getElementById("title").textContent = TYPE_CONFIG.advanced.title;
    restoreState(type);
    if (!submitAnimating) submitBtn.disabled = true;
    updateBalance();
    activeType = type;
    return;
  }

  simple.hidden = false;
  advanced.hidden = true;
  amount.required = true;
  document.getElementById("account1").required = true;
  document.getElementById("account2").required = true;
  setAdvancedRequired(false);
  if (!submitAnimating) submitBtn.disabled = false;

  const cfg = TYPE_CONFIG[type];
  document.getElementById("title").textContent = cfg.title;
  document.getElementById("label1").textContent = cfg.label1;
  document.getElementById("label2").textContent = cfg.label2;
  restoreState(type);
  activeType = type;
}

document.querySelectorAll('input[name="type"]').forEach((el) => {
  el.addEventListener("change", () => switchType(currentType()));
});

document.getElementById("add-row").addEventListener("click", addRow);

document.getElementById("entry-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  saveCurrentState();
  let payload;

  if (isAdvanced()) {
    const postings = [];
    document.querySelectorAll(".posting-row").forEach((row) => {
      postings.push({
        account: row.querySelector(".posting-account").value,
        amount: parseFloat(row.querySelector(".posting-amount").value),
      });
    });
    payload = {
      type: "advanced",
      target_file: document.getElementById("target").value,
      date: document.getElementById("entry-date").value,
      transaction_account: document.getElementById("transaction_account").value,
      remark: document.getElementById("remark").value,
      postings,
    };
  } else {
    payload = {
      type: currentType(),
      account1: document.getElementById("account1").value,
      account2: document.getElementById("account2").value,
      amount: parseFloat(document.getElementById("amount").value),
      date: document.getElementById("entry-date").value,
      transaction_account: document.getElementById("transaction_account").value,
      remark: document.getElementById("remark").value,
    };
  }

  const successStart = Date.now();
  setBtnState("success");
  try {
    const res = await fetch("/api/entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.ok) {
      await sleep(Math.max(0, SUCCESS_MIN_MS - (Date.now() - successStart)));
      if (!isAdvanced()) clearSimpleForm(currentType());
      resetSubmitBtn();
    } else {
      setBtnState("error");
      await sleep(600);
      resetSubmitBtn();
    }
  } catch {
    setBtnState("error");
    await sleep(600);
    resetSubmitBtn();
  }
});

Promise.all([fetch("/api/accounts"), fetch("/api/files")])
  .then(([a, f]) => Promise.all([a.json(), f.json()]))
  .then(([acc, files]) => {
    accounts = acc;
    annualFiles = files;
    allAccountList = [
      ...acc.expenses,
      ...acc.income,
      ...acc.assets,
      ...acc.liabilities,
    ].sort();
    const today = new Date().toISOString().slice(0, 10);
    for (const t of ["expense", "income", "transfer", "advanced"]) {
      modeState[t].date = today;
    }
    switchType("expense");
  });
