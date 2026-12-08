// Marine Pulse front-end logic (local testing without a database)

document.addEventListener("DOMContentLoaded", function () {
  const STORAGE_KEY = "marinePulseDegreeData";
  const CAMPAIGN_GOAL_RM = 1000;

  const store = loadData();
  setupNav();
  setupSliders();
  setupModals();
  setupVolunteerForm();
  setupDonationForm();
  setupProductButtons();
  setupClearButton();
  renderDonationTable();
  renderCampaignSummary();

  function loadData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        return { volunteers: [], inquiries: [], pledges: [], orders: [] };
      }
      const parsed = JSON.parse(saved);
      return {
        volunteers: Array.isArray(parsed.volunteers) ? parsed.volunteers : [],
        inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
        pledges: Array.isArray(parsed.pledges) ? parsed.pledges : [],
        orders: Array.isArray(parsed.orders) ? parsed.orders : []
      };
    } catch (e) {
      return { volunteers: [], inquiries: [], pledges: [], orders: [] };
    }
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (e) {
      // Ignore storage quota errors during local testing
    }
  }

  function escapeText(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setupNav() {
    const menuBtn = document.getElementById("menuBtn");
    const navList = document.getElementById("navList");
    if (!menuBtn || !navList) return;

    menuBtn.addEventListener("click", function () {
      const isOpen = navList.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(isOpen));
    });
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("open");
    el.setAttribute("aria-hidden", "true");
  }

  function setupModals() {
    document.querySelectorAll("[data-open]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openModal(btn.getAttribute("data-open"));
      });
    });

    document.querySelectorAll("[data-close]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        closeModal(btn.getAttribute("data-close"));
      });
    });

    document.querySelectorAll(".modal-overlay").forEach(function (overlay) {
      overlay.addEventListener("click", function (event) {
        if (event.target === overlay) {
          overlay.classList.remove("open");
          overlay.setAttribute("aria-hidden", "true");
        }
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        document.querySelectorAll(".modal-overlay.open").forEach(function (overlay) {
          overlay.classList.remove("open");
          overlay.setAttribute("aria-hidden", "true");
        });
      }
    });
  }

  function renderVolunteerList() {
    const logBox = document.getElementById("volunteerLog");
    if (!logBox) return;

    if (store.volunteers.length === 0) {
      logBox.textContent = "No volunteer test sign-ups recorded yet.";
      return;
    }

    const listItems = store.volunteers
      .map(function (entry) {
        return (
          "<li><strong>" +
          escapeText(entry.name) +
          "</strong> (" +
          escapeText(entry.email) +
          ") - <span class='role-pill'>" +
          escapeText(entry.activity) +
          "</span> [" +
          escapeText(entry.shift) +
          "]</li>"
        );
      })
      .join("");

    logBox.innerHTML =
      "<div><strong>Registered Volunteers (Local Test Log):</strong></div><ul class='info-list'>" +
      listItems +
      "</ul>";
  }

  function setupVolunteerForm() {
    const form = document.getElementById("volunteerForm");
    if (!form) return;

    renderVolunteerList();

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      const name = document.getElementById("volName").value.trim();
      const email = document.getElementById("volEmail").value.trim();
      const activity = document.getElementById("volActivity").value;
      const selectedShift = form.querySelector("input[name='volShift']:checked");
      const shift = selectedShift ? selectedShift.value : "Morning Shift";
      const notes = document.getElementById("volNotes").value.trim();

      if (!name || !email || !activity) return;

      store.volunteers.push({
        name: name,
        email: email,
        activity: activity,
        shift: shift,
        notes: notes
      });

      saveData();
      renderVolunteerList();
      renderCampaignSummary();
      form.reset();
    });
  }

  function renderDonationTable() {
    const tbody = document.getElementById("donationTableBody");
    if (!tbody) return;

    if (store.pledges.length === 0) {
      tbody.innerHTML =
        "<tr><td colspan='4'>No test donations recorded yet.</td></tr>";
      return;
    }

    tbody.innerHTML = store.pledges
      .map(function (item, idx) {
        const donor = item.donor ? escapeText(item.donor) : "Anonymous";
        return (
          "<tr>" +
          "<td>" + (idx + 1) + "</td>" +
          "<td>" + donor + "</td>" +
          "<td>" + escapeText(item.method) + "</td>" +
          "<td>RM " + escapeText(Number(item.amount).toFixed(2)) + "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function renderCampaignSummary() {
    const totalPledgedEl = document.getElementById("campaignTotalPledged");
    const pledgeCountEl = document.getElementById("campaignPledgeCount");
    const volunteerCountEl = document.getElementById("campaignVolunteerCount");
    const progressBarEl = document.getElementById("campaignProgressBar");
    const progressTextEl = document.getElementById("campaignProgressText");

    if (
      !totalPledgedEl &&
      !pledgeCountEl &&
      !volunteerCountEl &&
      !progressBarEl &&
      !progressTextEl
    ) {
      return;
    }

    const totalRm = store.pledges.reduce(function (sum, item) {
      const val = parseFloat(item.amount);
      return sum + (isNaN(val) ? 0 : val);
    }, 0);

    const pct = Math.min(100, Math.round((totalRm / CAMPAIGN_GOAL_RM) * 100));

    if (totalPledgedEl) totalPledgedEl.textContent = "RM " + totalRm.toFixed(2);
    if (pledgeCountEl) pledgeCountEl.textContent = String(store.pledges.length);
    if (volunteerCountEl) volunteerCountEl.textContent = String(store.volunteers.length);
    if (progressBarEl) progressBarEl.style.width = pct + "%";
    if (progressTextEl) {
      progressTextEl.textContent =
        pct + "% of RM " + CAMPAIGN_GOAL_RM + " test target reached";
    }
  }

  function setupDonationForm() {
    const form = document.getElementById("donationForm");
    const statusBox = document.getElementById("donationStatus");
    if (!form || !statusBox) return;

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      const donorInput = document.getElementById("donorName");
      const donor = donorInput && donorInput.value.trim() ? donorInput.value.trim() : "Anonymous";
      const method = document.getElementById("payMethod").value;
      const amount = parseFloat(document.getElementById("payAmount").value);

      if (isNaN(amount) || amount < 1) return;

      store.pledges.push({
        donor: donor,
        method: method,
        amount: amount
      });

      saveData();
      renderDonationTable();
      renderCampaignSummary();

      statusBox.textContent =
        "Test pledge recorded: RM " +
        amount.toFixed(2) +
        " from " +
        donor +
        " via " +
        method +
        " (saved in browser).";
      form.reset();
    });
  }

  // Recycled products: carry product data over to the checkout page
  function setupProductButtons() {
    document.querySelectorAll("[data-product]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const name = btn.getAttribute("data-product") || "Recycled Product";
        const price = btn.getAttribute("data-price") || "25.00";
        window.location.href =
          "checkout.html?product=" + encodeURIComponent(name) +
          "&price=" + encodeURIComponent(price);
      });
    });
  }

  function setupClearButton() {
    const clearBtn = document.getElementById("clearDataBtn");
    if (!clearBtn) return;

    clearBtn.addEventListener("click", function () {
      store.volunteers = [];
      store.inquiries = [];
      store.pledges = [];
      saveData();
      renderVolunteerList();
      renderDonationTable();
      renderCampaignSummary();

      const inquiryStatus = document.getElementById("inquiryStatus");
      if (inquiryStatus) inquiryStatus.textContent = "Local test records cleared.";

      const donationStatus = document.getElementById("donationStatus");
      if (donationStatus) donationStatus.textContent = "Local test records cleared.";

      alert("Local test data cleared.");
    });
  }

  // ===== Sliders: show 3 cards at a time (2 on tablet, 1 on mobile),
  // navigate with Prev / Next buttons =====
  function setupSliders() {
    document.querySelectorAll("[data-slider]").forEach(function (slider) {
      const viewport = slider.querySelector(".slider-viewport");
      const track = slider.querySelector(".slider-track");
      const prevBtn = slider.querySelector("[data-slider-prev]");
      const nextBtn = slider.querySelector("[data-slider-next]");
      const statusEl = slider.querySelector("[data-slider-status]");
      if (!viewport || !track || !prevBtn || !nextBtn) return;

      const cards = Array.prototype.slice.call(track.children);
      let index = 0;

      function perView() {
        const width = viewport.clientWidth;
        if (width <= 540) return 1;
        if (width <= 980) return 2;
        return 3;
      }

      function maxIndex() {
        return Math.max(0, cards.length - perView());
      }

      function update() {
        index = Math.min(index, maxIndex());
        const gap = parseFloat(getComputedStyle(track).gap) || 0;
        const step = cards[0].getBoundingClientRect().width + gap;
        track.style.transform = "translateX(" + (-index * step) + "px)";

        prevBtn.disabled = index === 0;
        nextBtn.disabled = index >= maxIndex();
        if (statusEl) {
          statusEl.textContent =
            (index + 1) + " - " + Math.min(index + perView(), cards.length) +
            " of " + cards.length;
        }
      }

      prevBtn.addEventListener("click", function () {
        index = Math.max(0, index - perView());
        update();
      });

      nextBtn.addEventListener("click", function () {
        index = Math.min(maxIndex(), index + perView());
        update();
      });

      window.addEventListener("resize", update);
      update();
    });
  }
});