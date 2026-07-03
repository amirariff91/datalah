const API_BASE = "https://api.data.gov.my/opendosm";
const DATA_CATALOGUE_BASE = "https://api.data.gov.my/data-catalogue";

const endpoints = {
  cpi: "cpi_core",
  gdp: "gdp_qtr_real",
  jobs: "lfs_month",
  youthJobs: "lfs_month_youth",
  population: "population_malaysia",
  statePopulation: "population_state",
  districtPopulation: "population_district",
  income: "hh_income",
  inflation: "cpi_headline_inflation",
  trade: "trade_headline",
  ipi: "ipi",
  retail: "iowrt",
  railMonthly: "ridership_ktmb_monthly",
  railDaily: "ridership_ktmb_daily",
  fuel: "fuelprice",
  births: "births",
  vehicleFuel: "registrations_type_fuel",
};

const $ = (selector) => document.querySelector(selector);
const profileKey = "dataLahShareProfile";
let pendingShareCard = null;

const detailCards = [
  {
    selector: "#inflation-value",
    dataset: "cpi_headline_inflation",
    topic: "Prices",
    meaning: "Year-on-year inflation for the overall Consumer Price Index basket.",
    reading: "Use this to understand how much the general price basket changed compared with the same month last year.",
  },
  {
    selector: "#employed-value",
    dataset: "lfs_month",
    topic: "Jobs",
    meaning: "Number of people who are employed, simplified into millions.",
    reading: "This shows the size of Malaysia's employed workforce in the latest labour-force release.",
  },
  {
    selector: "#participation-value",
    dataset: "lfs_month",
    topic: "Jobs",
    meaning: "Share of working-age people who are working or actively looking for work.",
    reading: "A higher participation rate means more people are active in the labour market.",
  },
  {
    selector: "#gdp-abs-value",
    dataset: "gdp_qtr_real",
    topic: "Economy",
    meaning: "Quarterly real GDP value, simplified into RM billions.",
    reading: "This is the inflation-adjusted value of goods and services produced in the quarter.",
  },
  {
    selector: "#exports-value",
    dataset: "trade_headline",
    topic: "Trade",
    meaning: "Malaysia's latest monthly export value.",
    reading: "Exports show goods and services sold from Malaysia to the rest of the world.",
  },
  {
    selector: "#balance-value",
    dataset: "trade_headline",
    topic: "Trade",
    meaning: "Exports minus imports for the month.",
    reading: "A positive balance means Malaysia exported more than it imported in that period.",
  },
  {
    selector: "#ipi-value",
    dataset: "ipi",
    topic: "Industry",
    meaning: "Industrial Production Index growth from a year earlier.",
    reading: "This indicates whether factories, mining, and electricity output are expanding or slowing.",
  },
  {
    selector: "#retail-value",
    dataset: "iowrt",
    topic: "Retail",
    meaning: "Wholesale and retail trade sales growth from a year earlier.",
    reading: "This gives a quick signal for consumer and business spending activity.",
  },
  {
    selector: "#youth-jobs-value",
    dataset: "lfs_month_youth",
    topic: "Young workers",
    meaning: "Share of young adults aged 15 to 30 in the labour force who are unemployed.",
    reading: "This helps students, fresh graduates, and young workers read the job market without needing a technical report.",
  },
  {
    selector: "#train-rides-value",
    dataset: "ridership_ktmb_monthly",
    topic: "Transport",
    meaning: "Total monthly passenger rides across selected rail services in the latest month.",
    reading: "A higher number suggests more people are using rail for commuting, study, work, and travel.",
  },
  {
    selector: "#fuel-price-value",
    dataset: "fuelprice",
    topic: "Fuel",
    meaning: "Latest RON95 pump price per litre.",
    reading: "Fuel prices affect commuting, delivery costs, and weekend travel plans.",
  },
  {
    selector: "#birthday-value",
    dataset: "births",
    topic: "Birthday",
    meaning: "Number of babies registered as born in Malaysia on the selected day.",
    reading: "This makes birth data feel human: one day, one count, and a small window into Malaysia's newest generation.",
  },
  {
    selector: "#daily-train-value",
    dataset: "ridership_ktmb_daily",
    topic: "Transport",
    meaning: "Daily passenger rides across selected KTMB services.",
    reading: "Daily ridership shows how many people moved by train for work, study, family trips, and cross-border travel.",
  },
  {
    selector: "#ev-value",
    dataset: "registrations_type_fuel",
    topic: "EV watch",
    meaning: "Electric vehicle registrations in the latest monthly vehicle-registration snapshot.",
    reading: "Use this as a simple signal for how quickly electric vehicles are showing up in Malaysia's roads.",
  },
  {
    selector: "#quake-value",
    dataset: "weather_earthquake",
    topic: "Shake watch",
    meaning: "Magnitude and distance for a recent regional earthquake notice.",
    reading: "This is not a panic card. It turns a technical alert into a quick sense of location, distance, and strength.",
  },
  {
    selector: "#cpi-value",
    dataset: "cpi_core",
    topic: "Prices",
    meaning: "Core CPI index for the overall basket.",
    reading: "CPI is a price thermometer. Higher index values mean the basket is generally more expensive than before.",
  },
  {
    selector: "#gdp-value",
    dataset: "gdp_qtr_real",
    topic: "Growth",
    meaning: "Real GDP growth compared with the same quarter a year earlier.",
    reading: "This shows whether Malaysia is producing more after adjusting for price changes.",
  },
  {
    selector: "#jobs-value",
    dataset: "lfs_month",
    topic: "Work",
    meaning: "Unemployment rate in the latest labour-force release.",
    reading: "This is the share of the labour force that is actively looking for work but not employed.",
  },
  {
    selector: "#pop-value",
    dataset: "population_malaysia",
    topic: "Population",
    meaning: "Malaysia population, simplified into millions.",
    reading: "Population helps plan schools, hospitals, transport, housing, and local services.",
  },
  {
    selector: "#income-value",
    dataset: "hh_income",
    topic: "Household income",
    meaning: "Median household income for Malaysian households.",
    reading: "Median means the middle household: half are above this income and half are below it.",
  },
  {
    selector: "#state-bars",
    dataset: "population_state",
    topic: "State population",
    meaning: "Top states by latest available population rows.",
    reading: "State-level data shows how Malaysia differs by place, not only by national average.",
  },
];

function apiUrl(id, limit = 20) {
  return `${API_BASE}?id=${id}&limit=${limit}&sort=-date`;
}

function filteredApiUrl(id, limit, filters) {
  const params = new URLSearchParams({
    id,
    limit: String(limit),
    sort: "-date",
    filter: filters.join(","),
  });
  return `${API_BASE}?${params.toString()}`;
}

function catalogueUrl(id, limit = 20) {
  return `${DATA_CATALOGUE_BASE}?id=${id}&limit=${limit}&sort=-date`;
}

function earthquakeUrl(limit = 10) {
  return `https://api.data.gov.my/weather/warning/earthquake?limit=${limit}`;
}

async function fetchRows(id, limit) {
  const response = await fetch(apiUrl(id, limit));
  if (!response.ok) throw new Error(`${id} request failed`);
  return response.json();
}

async function fetchFilteredRows(id, limit, filters) {
  const response = await fetch(filteredApiUrl(id, limit, filters));
  if (!response.ok) throw new Error(`${id} filtered request failed`);
  return response.json();
}

async function fetchCatalogueRows(id, limit) {
  const response = await fetch(catalogueUrl(id, limit));
  if (!response.ok) throw new Error(`${id} request failed`);
  return response.json();
}

async function fetchEarthquakeRows(limit) {
  const response = await fetch(earthquakeUrl(limit));
  if (!response.ok) throw new Error("Earthquake request failed");
  return response.json();
}

function formatMonth(dateString) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Latest record";
  return date.toLocaleDateString("en-MY", { month: "short", year: "numeric" });
}

function formatDay(dateString) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Latest record";
  return date.toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" });
}

function formatQuarter(dateString) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Latest quarter";
  const quarter = Math.floor(date.getMonth() / 3) + 1;
  return `Q${quarter} ${date.getFullYear()}`;
}

function formatYear(dateString) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Latest year";
  return String(date.getFullYear());
}

function compactMillions(thousandPeople) {
  return `${(Number(thousandPeople) / 1000).toFixed(1)}m`;
}

function compactThousands(thousandPeople) {
  return `${Number(thousandPeople).toLocaleString("en-MY", { maximumFractionDigits: 1 })}k`;
}

function compactCount(value) {
  const number = Number(value);
  if (number >= 1_000_000) return `${(number / 1_000_000).toFixed(2)}m`;
  if (number >= 1000) return `${Math.round(number / 1000).toLocaleString("en-MY")}k`;
  return number.toLocaleString("en-MY");
}

function formatPercent(value) {
  const number = Number(value);
  return `${number.toFixed(number < 10 ? 1 : 0)}%`;
}

function rmBillions(value) {
  return `RM${(Number(value) / 1_000_000_000).toFixed(1)}b`;
}

function rmMillions(value) {
  return `RM${(Number(value) / 1000).toFixed(1)}b`;
}

function setText(selector, text) {
  const node = $(selector);
  if (node) node.textContent = text;
}

function setDetailHistory(selector, rows) {
  const card = nearestCard($(selector));
  if (!card) return;
  card.dataset.detailHistory = JSON.stringify(rows.slice(0, 5));
}

function readDetailHistory(card) {
  try {
    return JSON.parse(card.dataset.detailHistory || "[]");
  } catch (error) {
    return [];
  }
}

function getProfile() {
  try {
    return JSON.parse(localStorage.getItem(profileKey));
  } catch (error) {
    return null;
  }
}

function saveProfile(profile) {
  localStorage.setItem(profileKey, JSON.stringify(profile));
}

function showToast(message) {
  const toast = $("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    toast.hidden = true;
  }, 3200);
}

function openProfileModal() {
  const modal = $("#profile-modal");
  const profile = getProfile();
  if (!modal) return;

  if (profile) {
    const name = $("#profile-name");
    if (name) name.value = profile.name || "";
    const state = $("#profile-state");
    const role = $("#profile-role");
    if (state) state.value = profile.state || "";
    if (role) role.value = profile.role || "Citizen";
  }

  modal.hidden = false;
  $("#profile-name")?.focus();
}

function closeProfileModal() {
  const modal = $("#profile-modal");
  if (modal) modal.hidden = true;
}

function nearestCard(node) {
  return node?.closest("article, aside, .state-section");
}

function assignDetail(card, detail) {
  if (!card) return;
  Object.entries(detail).forEach(([key, value]) => {
    card.dataset[`detail${key[0].toUpperCase()}${key.slice(1)}`] = value;
  });
  card.classList.add("clickable-data");
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", `Show details for ${detail.title || card.querySelector("h2, h3")?.textContent?.trim() || "this data"}`);
}

function annotateDataCards() {
  detailCards.forEach((detail) => {
    const node = $(detail.selector);
    const card = nearestCard(node);
    const title = card?.querySelector("h2, h3")?.textContent?.trim() || detail.topic;
    assignDetail(card, { ...detail, title });
  });
}

function cardShareText(card) {
  const title = card.querySelector("h2, h3")?.textContent?.trim() || "Malaysia data";
  const value =
    card.querySelector(".metric-value, .number-value, strong")?.textContent?.trim() || "";
  const meta =
    card.querySelector(".number-meta, .metric-label, .state-meta, .plain-meaning")?.textContent?.trim() ||
    "";
  const section = card.closest("section")?.querySelector(".eyebrow")?.textContent?.trim();
  const parts = [`Data-Lah: ${title}`];
  if (value) parts.push(value);
  if (meta) parts.push(meta);
  if (section) parts.push(section);
  return parts.join(" | ");
}

async function copyShareText(payload) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(`${payload.text}\n${payload.url}`);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = `${payload.text}\n${payload.url}`;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
}

async function shareCard(card) {
  const profile = getProfile();
  if (!profile?.name || !profile?.state) {
    pendingShareCard = card;
    openProfileModal();
    showToast("Register your profile first, then sharing unlocks.");
    return;
  }

  const sectionId = card.closest("section")?.id;
  const url = sectionId
    ? `${window.location.origin}${window.location.pathname}#${sectionId}`
    : window.location.href;
  const payload = {
    title: "Data-Lah",
    text: `${cardShareText(card)}\nShared by ${profile.name} from ${profile.state}.`,
    url,
  };

  try {
    if (navigator.share) {
      await navigator.share(payload);
      showToast("Ready to share from your device.");
    } else {
      await copyShareText(payload);
      showToast("Share text copied to clipboard.");
    }
  } catch (error) {
    showToast("Sharing was cancelled.");
  }
}

function addShareButtons() {
  document.querySelectorAll(".number-card").forEach((card) => {
    if (card.querySelector("[data-share-button]")) return;
    const button = document.createElement("button");
    button.className = "share-button";
    button.type = "button";
    button.dataset.shareButton = "true";
    button.textContent = "Share";
    button.addEventListener("click", () => shareCard(card));
    card.appendChild(button);
  });
}

function detailFromCard(card) {
  const value =
    card.dataset.detailValue ||
    card.querySelector(".metric-value, .number-value, strong")?.textContent?.trim() ||
    "Open this card after live data loads";
  const period =
    card.dataset.detailPeriod ||
    card.querySelector(".number-meta, .small, .state-meta, .plain-meaning")?.textContent?.trim() ||
    "Latest available";

  return {
    title: card.dataset.detailTitle || card.querySelector("h2, h3")?.textContent?.trim() || "Malaysia data",
    value,
    period,
    dataset: card.dataset.detailDataset || "See source panel",
    topic: card.dataset.detailTopic || card.closest("section")?.querySelector(".eyebrow")?.textContent?.trim() || "Data details",
    meaning: card.dataset.detailMeaning || card.querySelector("p:last-of-type")?.textContent?.trim() || "Simplified public data card.",
    reading: card.dataset.detailReading || "This panel gives extra context for the selected Data-Lah item.",
  };
}

function openDetailModal(card) {
  const detail = detailFromCard(card);
  const history = readDetailHistory(card);
  setText("#detail-topic", detail.topic);
  setText("#detail-title", detail.title);
  setText("#detail-value", detail.value);
  setText("#detail-period", detail.period);
  setText("#detail-reading", detail.reading);
  setText("#detail-meaning", detail.meaning);

  const historyPanel = $("#detail-history");
  const historyList = $("#detail-history-list");
  if (historyPanel && historyList) {
    historyPanel.hidden = history.length === 0;
    historyList.innerHTML = history
      .map(
        (item) => `
          <div class="history-row">
            <span>${item.label}</span>
            <strong>${item.value}</strong>
          </div>
        `
      )
      .join("");
  }

  const modal = $("#detail-modal");
  if (modal) modal.hidden = false;
  $("#detail-close")?.focus();
}

function closeDetailModal() {
  const modal = $("#detail-modal");
  if (modal) modal.hidden = true;
}

function initDataDetails() {
  annotateDataCards();
  document.querySelectorAll(".clickable-data").forEach((card) => {
    card.addEventListener("click", (event) => {
      if (event.target.closest("a, button")) return;
      openDetailModal(card);
    });
    card.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      openDetailModal(card);
    });
  });

  $("#detail-close")?.addEventListener("click", closeDetailModal);
  $("#detail-modal")?.addEventListener("click", (event) => {
    if (event.target.id === "detail-modal") closeDetailModal();
  });
}

function initProfileSharing() {
  $("#profile-button")?.addEventListener("click", () => {
    pendingShareCard = null;
    openProfileModal();
  });

  $("#profile-close")?.addEventListener("click", closeProfileModal);
  $("#profile-modal")?.addEventListener("click", (event) => {
    if (event.target.id === "profile-modal") closeProfileModal();
  });

  $("#profile-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const profile = {
      name: $("#profile-name")?.value.trim(),
      state: $("#profile-state")?.value,
      role: $("#profile-role")?.value || "Citizen",
      savedAt: new Date().toISOString(),
    };

    if (!profile.name || !profile.state) {
      showToast("Name and state are required before sharing.");
      return;
    }

    saveProfile(profile);
    closeProfileModal();
    showToast("Profile saved. Sharing is unlocked.");

    if (pendingShareCard) {
      const card = pendingShareCard;
      pendingShareCard = null;
      shareCard(card);
    }
  });
}

async function loadSnapshotCards() {
  const settled = await Promise.allSettled([
    fetchRows(endpoints.cpi, 10),
    fetchRows(endpoints.gdp, 12),
    fetchRows(endpoints.jobs, 3),
    fetchRows(endpoints.population, 20),
  ]);

  const [cpiRows, gdpRows, lfsRows, popRows] = settled.map((result) =>
    result.status === "fulfilled" ? result.value : []
  );

  try {
    const cpi = cpiRows.find((row) => row.division === "overall" && row.index);
    const gdp = gdpRows.find((row) => row.series === "growth_yoy");
    const jobs = lfsRows.find((row) => row.u_rate);
    const population = popRows.find(
      (row) =>
        row.age === "overall" &&
        row.sex === "both" &&
        row.ethnicity === "overall" &&
        row.population
    );

    if (cpi) {
      setText("#cpi-value", Number(cpi.index).toFixed(1));
      setText("#cpi-date", formatMonth(cpi.date));
      setDetailHistory(
        "#cpi-value",
        cpiRows
          .filter((row) => row.division === "overall" && row.index)
          .map((row) => ({ label: formatMonth(row.date), value: Number(row.index).toFixed(1) }))
      );
    }

    if (gdp) {
      setText("#gdp-value", `${Number(gdp.value).toFixed(1)}%`);
      setText("#gdp-date", formatQuarter(gdp.date));
      setDetailHistory(
        "#gdp-value",
        gdpRows
          .filter((row) => row.series === "growth_yoy")
          .map((row) => ({ label: formatQuarter(row.date), value: `${Number(row.value).toFixed(1)}%` }))
      );
    }

    if (jobs) {
      setText("#jobs-value", `${Number(jobs.u_rate).toFixed(1)}%`);
      setText("#jobs-date", formatMonth(jobs.date));
      setDetailHistory(
        "#jobs-value",
        lfsRows
          .filter((row) => row.u_rate)
          .map((row) => ({ label: formatMonth(row.date), value: `${Number(row.u_rate).toFixed(1)}%` }))
      );
    }

    if (population) {
      setText("#pop-value", compactMillions(population.population));
      setText("#pop-date", formatYear(population.date));
      setDetailHistory(
        "#pop-value",
        popRows
          .filter(
            (row) =>
              row.age === "overall" &&
              row.sex === "both" &&
              row.ethnicity === "overall" &&
              row.population
          )
          .map((row) => ({ label: formatYear(row.date), value: compactMillions(row.population) }))
      );
    }
  } catch (error) {
    // Individual cards keep their loading state if their source is unavailable.
  }

  document.querySelectorAll(".live-card .small").forEach((node) => {
    if (node.textContent === "Loading...") node.textContent = "Data unavailable";
  });
}

async function loadIncome() {
  try {
    const rows = await fetchRows(endpoints.income, 5);
    const income = rows.find((row) => row.income_median);
    if (!income) throw new Error("No income row found");
    setText("#income-value", `RM${Number(income.income_median).toLocaleString("en-MY")}`);
    setText(
      "#income-date",
      `Latest household income release: ${formatYear(income.date)}`
    );
    setDetailHistory(
      "#income-value",
      rows
        .filter((row) => row.income_median)
        .map((row) => ({
          label: formatYear(row.date),
          value: `RM${Number(row.income_median).toLocaleString("en-MY")}`,
        }))
    );
  } catch (error) {
    setText("#income-value", "RM--");
    setText("#income-date", "Household income data unavailable");
  }
}

async function loadMoreNumbers() {
  const settled = await Promise.allSettled([
    fetchRows(endpoints.inflation, 20),
    fetchRows(endpoints.gdp, 12),
    fetchRows(endpoints.jobs, 3),
    fetchRows(endpoints.trade, 12),
    fetchRows(endpoints.ipi, 12),
    fetchRows(endpoints.retail, 12),
  ]);

  const [inflationRows, gdpRows, lfsRows, tradeRows, ipiRows, retailRows] =
    settled.map((result) => (result.status === "fulfilled" ? result.value : []));

  try {
    const inflation = inflationRows.find(
      (row) => row.division === "overall" && row.inflation_yoy !== undefined
    );
    const gdpAbs = gdpRows.find((row) => row.series === "abs");
    const labour = lfsRows.find((row) => row.lf_employed && row.p_rate);
    const tradeAbs = tradeRows.find((row) => row.series === "abs");
    const ipi = ipiRows.find((row) => row.series === "growth_yoy");
    const retail = retailRows.find((row) => row.series === "growth_yoy");

    if (inflation) {
      setText("#inflation-value", `${Number(inflation.inflation_yoy).toFixed(1)}%`);
      setText("#inflation-meta", `${formatMonth(inflation.date)} YoY`);
      setDetailHistory(
        "#inflation-value",
        inflationRows
          .filter((row) => row.division === "overall" && row.inflation_yoy !== undefined)
          .map((row) => ({
            label: `${formatMonth(row.date)} YoY`,
            value: `${Number(row.inflation_yoy).toFixed(1)}%`,
          }))
      );
    }

    if (labour) {
      setText("#employed-value", compactMillions(labour.lf_employed));
      setText("#employed-meta", formatMonth(labour.date));
      setText("#participation-value", `${Number(labour.p_rate).toFixed(1)}%`);
      setText("#participation-meta", formatMonth(labour.date));
      setDetailHistory(
        "#employed-value",
        lfsRows
          .filter((row) => row.lf_employed)
          .map((row) => ({ label: formatMonth(row.date), value: compactMillions(row.lf_employed) }))
      );
      setDetailHistory(
        "#participation-value",
        lfsRows
          .filter((row) => row.p_rate)
          .map((row) => ({ label: formatMonth(row.date), value: `${Number(row.p_rate).toFixed(1)}%` }))
      );
    }

    if (gdpAbs) {
      setText("#gdp-abs-value", rmMillions(gdpAbs.value));
      setText("#gdp-abs-meta", formatQuarter(gdpAbs.date));
      setDetailHistory(
        "#gdp-abs-value",
        gdpRows
          .filter((row) => row.series === "abs")
          .map((row) => ({ label: formatQuarter(row.date), value: rmMillions(row.value) }))
      );
    }

    if (tradeAbs) {
      setText("#exports-value", rmBillions(tradeAbs.exports));
      setText("#exports-meta", formatMonth(tradeAbs.date));
      setText("#balance-value", rmBillions(tradeAbs.balance));
      setText("#balance-meta", formatMonth(tradeAbs.date));
      setDetailHistory(
        "#exports-value",
        tradeRows
          .filter((row) => row.series === "abs" && row.exports !== undefined)
          .map((row) => ({ label: formatMonth(row.date), value: rmBillions(row.exports) }))
      );
      setDetailHistory(
        "#balance-value",
        tradeRows
          .filter((row) => row.series === "abs" && row.balance !== undefined)
          .map((row) => ({ label: formatMonth(row.date), value: rmBillions(row.balance) }))
      );
    }

    if (ipi) {
      setText("#ipi-value", `${Number(ipi.index).toFixed(1)}%`);
      setText("#ipi-meta", `${formatMonth(ipi.date)} YoY`);
      setDetailHistory(
        "#ipi-value",
        ipiRows
          .filter((row) => row.series === "growth_yoy" && row.index !== undefined)
          .map((row) => ({ label: `${formatMonth(row.date)} YoY`, value: `${Number(row.index).toFixed(1)}%` }))
      );
    }

    if (retail) {
      setText("#retail-value", `${Number(retail.sales).toFixed(1)}%`);
      setText("#retail-meta", `${formatMonth(retail.date)} YoY`);
      setDetailHistory(
        "#retail-value",
        retailRows
          .filter((row) => row.series === "growth_yoy" && row.sales !== undefined)
          .map((row) => ({ label: `${formatMonth(row.date)} YoY`, value: `${Number(row.sales).toFixed(1)}%` }))
      );
    }
  } catch (error) {
    // Individual panels keep their loading state if their source is unavailable.
  }

  document.querySelectorAll(".number-meta").forEach((node) => {
    if (node.textContent === "Loading...") node.textContent = "Data unavailable";
  });
}

function monthlyRideTotals(rows) {
  const totals = new Map();
  rows
    .filter((row) => row.date && row.ridership !== undefined)
    .forEach((row) => {
      totals.set(row.date, (totals.get(row.date) || 0) + Number(row.ridership));
    });
  return Array.from(totals.entries())
    .map(([date, total]) => ({ date, total }))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

function dailyRideTotals(rows) {
  return monthlyRideTotals(rows);
}

function latestVehicleFuelRows(rows) {
  const datedRows = latestDateRows(rows.filter((row) => row.date && row.registrations !== undefined));
  const total = datedRows.find((row) => row.fuel === "all_fuels" && row.type === "all_types");
  const electric = datedRows.find((row) => row.fuel === "electric" && row.type === "all_types");
  return { rows: datedRows, total, electric };
}

function ageGroupFor(age) {
  if (age === "overall") return null;
  const start = age === "85+" ? 85 : Number(String(age).split("-")[0]);
  if (Number.isNaN(start)) return null;
  if (start <= 14) return "Children 0-14";
  if (start <= 29) return "Youth 15-29";
  if (start <= 64) return "Adults 30-64";
  return "Older 65+";
}

function stateDistrictRows(rows) {
  return rows.filter(
    (row) =>
      row.sex === "overall" &&
      row.ethnicity === "overall" &&
      row.population !== undefined
  );
}

function latestDateRows(rows) {
  const dates = rows
    .map((row) => row.date)
    .filter(Boolean)
    .sort((a, b) => new Date(b) - new Date(a));
  const latestDate = dates[0];
  return latestDate ? rows.filter((row) => row.date === latestDate) : rows;
}

function districtTotals(rows) {
  return stateDistrictRows(rows)
    .filter((row) => row.age === "overall")
    .sort((a, b) => Number(b.population) - Number(a.population));
}

function ageShares(rows) {
  const totals = new Map();
  const ageRows = stateDistrictRows(rows).filter((row) => row.age !== "overall");
  ageRows.forEach((row) => {
    const group = ageGroupFor(row.age);
    if (!group) return;
    totals.set(group, (totals.get(group) || 0) + Number(row.population));
  });

  const total = Array.from(totals.values()).reduce((sum, value) => sum + value, 0);
  return ["Children 0-14", "Youth 15-29", "Adults 30-64", "Older 65+"].map((label) => {
    const value = totals.get(label) || 0;
    return {
      label,
      value,
      percent: total ? (value / total) * 100 : 0,
    };
  });
}

async function showStateDetails(state) {
  const panel = $("#state-drilldown");
  const title = $("#state-detail-title");
  const meta = $("#state-detail-meta");
  const ageTarget = $("#state-age-groups");
  const districtTarget = $("#district-bars");
  if (!panel || !title || !meta || !ageTarget || !districtTarget) return;

  panel.hidden = false;
  title.textContent = state;
  meta.textContent = "Loading districts and age groups...";
  ageTarget.innerHTML = "";
  districtTarget.innerHTML = "";

  document.querySelectorAll(".state-bar-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.state === state);
  });

  try {
    const rows = await fetchFilteredRows(endpoints.districtPopulation, 500, [
      `${state}@state`,
      "overall@sex",
      "overall@ethnicity",
    ]);
    const latestRows = latestDateRows(rows);
    const districts = districtTotals(latestRows);
    const date = districts[0]?.date || rows[0]?.date;
    const max = Math.max(...districts.map((row) => Number(row.population)), 1);
    const shares = ageShares(latestRows);

    if (districts.length === 0) throw new Error("No district rows found");

    meta.textContent = date
      ? `${formatYear(date)} district population and age-group share`
      : "Latest district population and age-group share";

    ageTarget.innerHTML = shares
      .map(
        (group) => `
          <article class="age-share-card">
            <span>${group.label}</span>
            <strong>${group.percent.toFixed(1)}%</strong>
            <div class="bar-track"><span style="width: ${Math.max(3, group.percent)}%"></span></div>
            <small>${compactThousands(group.value)} people</small>
          </article>
        `
      )
      .join("");

    districtTarget.innerHTML = districts
      .map((row) => {
        const width = Math.max(8, (Number(row.population) / max) * 100);
        return `
          <div class="bar-row district-row">
            <span>${row.district}</span>
            <div class="bar-track"><span style="width: ${width}%"></span></div>
            <strong>${compactThousands(row.population)}</strong>
          </div>
        `;
      })
      .join("");
  } catch (error) {
    meta.textContent = "District data unavailable for this state right now.";
  }
}

async function loadYoungLife() {
  const settled = await Promise.allSettled([
    fetchRows(endpoints.youthJobs, 12),
    fetchCatalogueRows(endpoints.railMonthly, 60),
    fetchCatalogueRows(endpoints.fuel, 60),
  ]);

  const [youthRows, railRows, fuelRows] = settled.map((result) =>
    result.status === "fulfilled" ? result.value : []
  );

  try {
    const youth = youthRows.find((row) => row.u_rate_15_30 !== undefined);
    if (youth) {
      setText("#youth-jobs-value", `${Number(youth.u_rate_15_30).toFixed(1)}%`);
      setText("#youth-jobs-meta", `${formatMonth(youth.date)} rate`);
      setDetailHistory(
        "#youth-jobs-value",
        youthRows
          .filter((row) => row.u_rate_15_30 !== undefined)
          .map((row) => ({
            label: formatMonth(row.date),
            value: `${Number(row.u_rate_15_30).toFixed(1)}%`,
          }))
      );
    }

    const rideTotals = monthlyRideTotals(railRows);
    const latestRide = rideTotals[0];
    if (latestRide) {
      setText("#train-rides-value", compactCount(latestRide.total));
      setText("#train-rides-meta", formatMonth(latestRide.date));
      setDetailHistory(
        "#train-rides-value",
        rideTotals.map((row) => ({
          label: formatMonth(row.date),
          value: compactCount(row.total),
        }))
      );
    }

    const fuelLevels = fuelRows.filter(
      (row) => row.series_type === "level" && row.ron95 !== undefined
    );
    const fuel = fuelLevels[0];
    if (fuel) {
      setText("#fuel-price-value", `RM${Number(fuel.ron95).toFixed(2)}`);
      setText("#fuel-price-meta", `${formatDay(fuel.date)} per litre`);
      setDetailHistory(
        "#fuel-price-value",
        fuelLevels.map((row) => ({
          label: formatDay(row.date),
          value: `RM${Number(row.ron95).toFixed(2)}`,
        }))
      );
    }
  } catch (error) {
    // Individual panels keep their loading state if their source is unavailable.
  }

  document.querySelectorAll("#young-life .number-meta").forEach((node) => {
    if (node.textContent === "Loading...") node.textContent = "Data unavailable";
  });
}

async function loadFunMalaysia() {
  const settled = await Promise.allSettled([
    fetchCatalogueRows(endpoints.births, 30),
    fetchCatalogueRows(endpoints.railDaily, 30),
    fetchCatalogueRows(endpoints.vehicleFuel, 40),
    fetchEarthquakeRows(8),
  ]);

  const [birthRows, railRows, vehicleRows, quakeRows] = settled.map((result) =>
    result.status === "fulfilled" ? result.value : []
  );

  try {
    const birth = birthRows.find((row) => row.state === "Malaysia" && row.births !== undefined);
    if (birth) {
      setText("#birthday-value", compactCount(birth.births));
      setText("#birthday-meta", `${formatDay(birth.date)} births`);
      setDetailHistory(
        "#birthday-value",
        birthRows
          .filter((row) => row.state === "Malaysia" && row.births !== undefined)
          .map((row) => ({
            label: formatDay(row.date),
            value: `${compactCount(row.births)} births`,
          }))
      );
    }

    const rideTotals = dailyRideTotals(railRows);
    const latestRide = rideTotals[0];
    if (latestRide) {
      const latestServices = railRows.filter((row) => row.date === latestRide.date && row.ridership !== undefined);
      setText("#daily-train-value", compactCount(latestRide.total));
      setText("#daily-train-meta", formatDay(latestRide.date));
      setDetailHistory(
        "#daily-train-value",
        latestServices.map((row) => ({
          label: String(row.service || "Train service").replaceAll("_", " ").toUpperCase(),
          value: compactCount(row.ridership),
        }))
      );
    }

    const vehicle = latestVehicleFuelRows(vehicleRows);
    if (vehicle.electric && vehicle.total) {
      const share = (Number(vehicle.electric.registrations) / Number(vehicle.total.registrations)) * 100;
      setText("#ev-value", compactCount(vehicle.electric.registrations));
      setText("#ev-meta", `${formatMonth(vehicle.electric.date)} | ${formatPercent(share)} of new registrations`);
      setDetailHistory(
        "#ev-value",
        vehicle.rows
          .filter((row) => row.type === "all_types" && row.fuel !== "all_fuels")
          .map((row) => ({
            label: String(row.fuel || "Fuel").replaceAll("_", " "),
            value: compactCount(row.registrations),
          }))
      );
    }

    const quakes = quakeRows
      .filter((row) => row.localdatetime && row.magdefault !== undefined)
      .sort((a, b) => new Date(b.localdatetime) - new Date(a.localdatetime));
    const quake = quakes[0];
    if (quake) {
      setText("#quake-value", `M${Number(quake.magdefault).toFixed(1)}`);
      setText("#quake-meta", quake.n_distancemas || formatDay(quake.localdatetime));
      setDetailHistory(
        "#quake-value",
        quakes.map((row) => ({
          label: `${formatDay(row.localdatetime)} | ${row.location}`,
          value: `M${Number(row.magdefault).toFixed(1)}`,
        }))
      );
    }
  } catch (error) {
    // Individual fun panels keep their loading state if their source is unavailable.
  }

  document.querySelectorAll("#fun-malaysia .number-meta").forEach((node) => {
    if (node.textContent === "Loading...") node.textContent = "Data unavailable";
  });
}

function renderStateBars(rows) {
  const target = $("#state-bars");
  const meta = $("#state-meta");
  if (!target || !meta) return;

  const latestRows = rows
    .filter(
      (row) =>
        row.age === "overall_age" &&
        row.sex === "overall_sex" &&
        row.ethnicity === "overall_ethnicity" &&
        row.population
    )
    .sort((a, b) => Number(b.population) - Number(a.population));

  const date = latestRows[0]?.date;
  const topStates = latestRows.slice(0, 8);
  const max = Math.max(...topStates.map((row) => Number(row.population)));

  target.innerHTML = topStates
    .map((row) => {
      const width = Math.max(8, (Number(row.population) / max) * 100);
      return `
        <button class="bar-row state-bar-button" type="button" data-state="${row.state}">
          <span>${row.state}</span>
          <div class="bar-track"><span style="width: ${width}%"></span></div>
          <strong>${compactMillions(row.population)}</strong>
        </button>
      `;
    })
    .join("");

  target.addEventListener("click", (event) => {
    const button = event.target.closest(".state-bar-button");
    if (!button) return;
    event.stopPropagation();
    showStateDetails(button.dataset.state);
  });

  meta.textContent = date
    ? `Top states by population, ${formatYear(date)}. Click a state for districts and age groups.`
    : "Latest state population";
  setDetailHistory(
    "#state-bars",
    topStates.map((row) => ({ label: row.state, value: compactMillions(row.population) }))
  );
}

async function loadStatePopulation() {
  try {
    const rows = await fetchRows(endpoints.statePopulation, 2000);
    renderStateBars(rows);
    const firstState = $("#state-bars .state-bar-button")?.dataset.state;
    if (firstState) showStateDetails(firstState);
  } catch (error) {
    setText("#state-meta", "State population data unavailable");
  }
}

addShareButtons();
initProfileSharing();
initDataDetails();
loadSnapshotCards();
loadIncome();
loadMoreNumbers();
loadYoungLife();
loadFunMalaysia();
loadStatePopulation();
