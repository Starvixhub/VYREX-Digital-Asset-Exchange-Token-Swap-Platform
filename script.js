const TOKENS = {
  ETH:  { name: "Ethereum",  icon: "Ξ", color: "#627eea", price: 2321.80, balance: 2.4, change: 2.41 },
  BTC:  { name: "Bitcoin",   icon: "₿", color: "#f7931a", price: 71842.00, balance: 0.18, change: 1.82 },
  SOL:  { name: "Solana",    icon: "◎", color: "#9945ff", price: 183.44, balance: 12.5, change: 4.16 },
  USDC: { name: "USD Coin",  icon: "$", color: "#2775ca", price: 1.00, balance: 2841, change: 0.01 },
  BNB:  { name: "BNB",       icon: "⬡", color: "#f0b90b", price: 416.20, balance: 3.2, change: -0.74 },
  LINK: { name: "Chainlink", icon: "⬡", color: "#2a5ada", price: 14.22, balance: 88, change: 1.26 }
};

const $ = id => document.getElementById(id);

let payToken = "ETH";
let receiveToken = "USDC";
let slippage = 0.5;
let modalSide = "pay";
let toastTimer;
let refreshCount = 0;

const formatNumber = (value, max = 4) =>
  Number(value).toLocaleString("en-US", {
    maximumFractionDigits: max
  });

const formatUSD = value =>
  "$" + Number(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

function getRate(from, to) {
  return TOKENS[from].price / TOKENS[to].price;
}

function getAmount() {
  const value = Number($("payAmount").value);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function getFee(amount) {
  // Illustrative fee model, not an actual network quote.
  return 1.25 + Math.min(amount * TOKENS[payToken].price * 0.001, 12);
}

function getImpact(amount) {
  // A visual estimate only. Real impact requires liquidity-pool data.
  const usdValue = amount * TOKENS[payToken].price;
  return Math.min(0.03 + usdValue / 2000000, 4);
}

function setTokenIcon(element, symbol) {
  const token = TOKENS[symbol];
  element.textContent = token.icon;
  element.style.setProperty("--token-color", token.color);
  element.style.background = token.color;
}

function renderTokenLabels() {
  const pay = TOKENS[payToken];
  const receive = TOKENS[receiveToken];

  $("paySymbol").textContent = payToken;
  $("receiveSymbol").textContent = receiveToken;

  setTokenIcon($("payIcon"), payToken);
  setTokenIcon($("receiveIcon"), receiveToken);

  $("payBalance").textContent =
    formatNumber(pay.balance) + " " + payToken;

  $("receiveBalance").textContent =
    formatNumber(receive.balance) + " " + receiveToken;

  $("chartTitle").textContent = payToken + " / " + receiveToken;
}

function renderMarket() {
  $("marketList").innerHTML = Object.entries(TOKENS)
    .map(([symbol, token]) => {
      const changeClass = token.change >= 0 ? "up" : "down";
      const changeSign = token.change > 0 ? "+" : "";

      return `
        <div class="market-row">
          <div class="market-asset">
            <span class="token-icon"
              style="--token-color:${token.color};background:${token.color}">
              ${token.icon}
            </span>
            <div>
              <strong>${symbol}</strong>
              <small>${token.name}</small>
            </div>
          </div>
          <div class="market-price">
            <strong>${formatUSD(token.price)}</strong>
            <small class="${changeClass}">
              ${changeSign}${token.change.toFixed(2)}%
            </small>
          </div>
        </div>`;
    })
    .join("");
}

function calculateSwap() {
  const amount = getAmount();
  const rate = getRate(payToken, receiveToken);
  const output = amount * rate;

  const payUSD = amount * TOKENS[payToken].price;
  const receiveUSD = output * TOKENS[receiveToken].price;

  const impact = getImpact(amount);
  const fee = getFee(amount);
  const minimum = output * (1 - slippage / 100);

  $("receiveAmount").value =
    amount > 0 ? formatNumber(output, 8) : "";

  $("payUsd").textContent = "≈ " + formatUSD(payUSD);
  $("receiveUsd").textContent = "≈ " + formatUSD(receiveUSD);

  $("rateText").textContent =
    `1 ${payToken} = ${formatNumber(rate, 8)} ${receiveToken}`;

  $("priceImpact").textContent = impact.toFixed(2) + "%";
  $("priceImpact").className =
    impact < 0.1 ? "positive" : "";

  $("slippageDisplay").textContent =
    slippage.toFixed(2) + "%";

  $("networkFee").textContent = "~" + formatUSD(fee);

  $("minReceived").textContent =
    formatNumber(minimum, 8) + " " + receiveToken;

  $("chartPrice").textContent =
    formatUSD(TOKENS[payToken].price / TOKENS[receiveToken].price);

  $("chartChange").textContent =
    (TOKENS[payToken].change >= 0 ? "+" : "") +
    TOKENS[payToken].change.toFixed(2) + "%";

  $("chartChange").className =
    TOKENS[payToken].change >= 0 ? "up" : "down";

  const invalid = amount <= 0;
  const insufficient = amount > TOKENS[payToken].balance;
  const sameToken = payToken === receiveToken;

  $("reviewBtn").disabled = invalid || insufficient || sameToken;

  $("reviewBtn").style.opacity =
    invalid || insufficient || sameToken ? ".5" : "1";

  $("reviewBtn").querySelector("span:first-child").textContent =
    sameToken ? "Choose different tokens" :
    insufficient ? "Insufficient demo balance" :
    invalid ? "Enter an amount" : "Review swap";

  drawChart();
}

function drawChart() {
  const base = getRate(payToken, receiveToken);
  const seed = payToken.length * 19 + receiveToken.length * 7;

  const points = Array.from({ length: 36 }, (_, i) => {
    const trend = i * 0.12;
    const wave =
      Math.sin(i * 0.55 + seed) * 1.5 +
      Math.sin(i * 0.19 + seed * 0.4) * 2.2;

    return Math.max(1, 45 + trend + wave);
  });

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;

  const coords = points.map((value, i) => ({
    x: (i / (points.length - 1)) * 350 + 5,
    y: 130 - ((value - min) / range) * 110
  }));

  const line = coords
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");

  const area =
    line + ` L ${coords[coords.length - 1].x} 145 L ${coords[0].x} 145 Z`;

  $("chartLine").setAttribute("d", line);
  $("chartArea").setAttribute("d", area);

  // Keep the displayed price tied to the simulated exchange rate.
  $("chartPrice").textContent = formatUSD(base);
}

function renderTokenList(query = "") {
  const search = query.trim().toLowerCase();

  const results = Object.entries(TOKENS).filter(([symbol, token]) =>
    symbol.toLowerCase().includes(search) ||
    token.name.toLowerCase().includes(search)
  );

  $("tokenList").innerHTML = results.map(([symbol, token]) => `
    <button class="token-option" data-token="${symbol}">
      <span class="token-icon"
        style="--token-color:${token.color};background:${token.color}">
        ${token.icon}
      </span>
      <span class="token-option-copy">
        <strong>${symbol}</strong>
        <small>${token.name} · Balance ${formatNumber(token.balance)}</small>
      </span>
      <span class="token-option-price">${formatUSD(token.price)}</span>
    </button>
  `).join("");

  if (!results.length) {
    $("tokenList").innerHTML =
      '<p class="settings-note">No matching assets found.</p>';
  }
}

function openTokenModal(side) {
  modalSide = side;
  $("tokenSearch").value = "";
  renderTokenList();
  $("tokenModal").classList.add("open");
  $("tokenSearch").focus();
}

function closeModal(id) {
  $(id).classList.remove("open");
}

function updateReview() {
  const amount = getAmount();
  const output = amount * getRate(payToken, receiveToken);

  $("reviewPay").textContent =
    `${formatNumber(amount, 8)} ${payToken}`;

  $("reviewReceive").textContent =
    `${formatNumber(output, 8)} ${receiveToken}`;

  $("reviewFee").textContent = formatUSD(getFee(amount));

  setTokenIcon($("reviewPayIcon"), payToken);
  setTokenIcon($("reviewReceiveIcon"), receiveToken);
}

function swapTokens() {
  if (payToken === receiveToken) return;

  const oldAmount = getAmount();
  const oldOutput = oldAmount * getRate(payToken, receiveToken);

  [payToken, receiveToken] = [receiveToken, payToken];

  $("payAmount").value = oldOutput > 0
    ? Number(oldOutput.toPrecision(8))
    : "";

  renderTokenLabels();
  calculateSwap();

  showToast("Exchange pair reversed");
}

// Token selection
$("payTokenBtn").addEventListener("click", () =>
  openTokenModal("pay")
);

$("receiveTokenBtn").addEventListener("click", () =>
  openTokenModal("receive")
);

$("closeTokenModal").addEventListener("click", () =>
  closeModal("tokenModal")
);

$("tokenSearch").addEventListener("input", event =>
  renderTokenList(event.target.value)
);

$("tokenList").addEventListener("click", event => {
  const button = event.target.closest("[data-token]");
  if (!button) return;

  const symbol = button.dataset.token;
  const otherToken = modalSide === "pay" ? receiveToken : payToken;

  if (symbol === otherToken) {
    showToast("Choose two different tokens");
    return;
  }

  if (modalSide === "pay") {
    payToken = symbol;
  } else {
    receiveToken = symbol;
  }

  closeModal("tokenModal");
  renderTokenLabels();
  calculateSwap();
});

// Amount and balances
$("payAmount").addEventListener("input", calculateSwap);

$("maxBtn").addEventListener("click", () => {
  $("payAmount").value = TOKENS[payToken].balance;
  calculateSwap();
});

// Reverse exchange pair
$("flipBtn").addEventListener("click", swapTokens);

// Settings panel
$("settingsBtn").addEventListener("click", event => {
  event.stopPropagation();
  $("settingsPanel").classList.toggle("open");
});

$("closeSettings").addEventListener("click", () =>
  $("settingsPanel").classList.remove("open")
);

document.addEventListener("click", event => {
  if (
    !$("settingsPanel").contains(event.target) &&
    !$("settingsBtn").contains(event.target)
  ) {
    $("settingsPanel").classList.remove("open");
  }
});

document.querySelectorAll("[data-slip]").forEach(button => {
  button.addEventListener("click", () => {
    slippage = Number(button.dataset.slip);

    document.querySelectorAll("[data-slip]").forEach(option =>
      option.classList.toggle("selected", option === button)
    );

    $("customSlippage").value = "";
    calculateSwap();
  });
});

$("customSlippage").addEventListener("input", event => {
  const value = Number(event.target.value);

  if (value >= 0.01 && value <= 50) {
    slippage = value;

    document.querySelectorAll("[data-slip]").forEach(option =>
      option.classList.remove("selected")
    );

    calculateSwap();
  }
});

// Simulated refresh, not a live market-data request.
$("refreshBtn").addEventListener("click", () => {
  const button = $("refreshBtn");
  button.classList.remove("spinning");
  void button.offsetWidth;
  button.classList.add("spinning");

  refreshCount++;

  Object.values(TOKENS).forEach(token => {
    const movement = (Math.random() - 0.5) * 0.002;
    token.price = Math.max(0.0001, token.price * (1 + movement));
  });

  renderMarket();
  renderTokenLabels();
  calculateSwap();

  showToast("Demo rates refreshed · #" + refreshCount);
});

// Preview modal
$("reviewBtn").addEventListener("click", () => {
  if (payToken === receiveToken || getAmount() <= 0) return;

  if (getAmount() > TOKENS[payToken].balance) {
    showToast("Amount exceeds demo balance");
    return;
  }

  updateReview();
  $("reviewModal").classList.add("open");
});

$("closeReview").addEventListener("click", () =>
  closeModal("reviewModal")
);

$("confirmDemoBtn").addEventListener("click", () => {
  closeModal("reviewModal");

  showToast(
    `Demo preview complete: ${formatNumber(getAmount())} ${payToken} → ` +
    `${formatNumber(getAmount() * getRate(payToken, receiveToken))} ${receiveToken}`
  );
});

// The wallet button intentionally does not connect a real wallet.
$("walletBtn").addEventListener("click", () => {
  showToast("Wallet integration is not enabled in this demo");
});

// Close overlays by clicking outside or pressing Escape.
["tokenModal", "reviewModal"].forEach(id => {
  $(id).addEventListener("click", event => {
    if (event.target === $(id)) closeModal(id);
  });
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeModal("tokenModal");
    closeModal("reviewModal");
    $("settingsPanel").classList.remove("open");
  }
});

// Initial render
renderTokenLabels();
renderMarket();
calculateSwap();
