// View layer: builds the whole UI from `state`. (Unchanged from the original single-file app.)
// ---------- Doctors / Surgeons: only the first row is shown, "View All" opens the full list ----------
// Columns match the Tailwind grid classes used below, so "one row" is right on every screen size.
function doctorCols() {
  const w = window.innerWidth;
  return w >= 1280 ? 6 : w >= 1024 ? 4 : w >= 640 ? 3 : 2;
}
function surgeonCols() {
  const w = window.innerWidth;
  return w >= 1280 ? 4 : w >= 640 ? 2 : 1;
}
const DOCTOR_GRID = 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 sm:gap-4';
const SURGEON_GRID = 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4';

function doctorCardHtml(doc) {
  return `
    <div class="p-4 bg-slate-50 rounded-xl border text-center space-y-1">
      <i data-lucide="${doc.icon}" class="w-6 h-6 mx-auto text-blue-600"></i>
      <h4 class="font-bold text-xs text-slate-800 mt-2">${doc.name}</h4>
      <p class="text-[11px] text-blue-600">${doc.specialty}</p>
      <p class="text-[10px] text-slate-400">Exp: ${doc.experience}</p>
      <span class="inline-block mt-2 bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-bold">OP ₹${doc.opFee}</span>
    </div>`;
}
function surgeonCardHtml(s) {
  return `
    <div class="p-4 bg-slate-50 rounded-xl border text-xs space-y-1">
      <h4 class="font-bold text-slate-800">${s.name}</h4>
      <p class="text-indigo-600 font-medium">${s.specialty}</p>
      <p class="text-slate-400">Exp: ${s.experience}</p>
      <p class="font-bold text-slate-800 mt-2">Fee: ₹${s.fee.toLocaleString()}</p>
    </div>`;
}
// Full-list popup (used for both doctors and surgeons)
function viewAllModalHtml(title, count, gridClass, cardsHtml, closeHandler) {
  return `
    <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-6" onclick="${closeHandler}">
      <div class="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[92dvh] flex flex-col" onclick="event.stopPropagation()">
        <div class="flex justify-between items-center px-4 sm:px-6 py-4 border-b shrink-0">
          <h3 class="font-bold text-slate-800 text-sm sm:text-base">${title} <span class="text-slate-400 font-normal">(${count})</span></h3>
          <button onclick="${closeHandler}" class="text-slate-400 hover:text-slate-700 font-bold text-lg leading-none px-2" aria-label="Close">✕</button>
        </div>
        <div class="p-4 sm:p-6 overflow-y-auto">
          <div class="${gridClass}">${cardsHtml}</div>
        </div>
      </div>
    </div>`;
}
const viewAllBtn = (label, handler) => `
  <div class="mt-4 text-center">
    <button onclick="${handler}" class="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow">${label}</button>
  </div>`;

// ---------- Check-in drawer: lab tests / scans related to the problem ----------
// Related options first; "Show all" reveals the rest of the catalog. No prices are shown.
function orderChecklistHtml(kind, selected, related, all, showAll) {
  const chosenExtra = selected.filter(x => !related.includes(x));
  const rest = all.filter(x => !related.includes(x) && !chosenExtra.includes(x));
  const item = (t) => `
    <label class="flex items-center space-x-2 bg-slate-50 p-2 rounded border cursor-pointer">
      <input type="checkbox" ${selected.includes(t) ? 'checked' : ''} onchange="toggleOrder('${kind}', decodeURIComponent('${encodeURIComponent(t)}'), this.checked)" />
      <span>${t}</span>
    </label>`;
  const grid = (list) => `<div class="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2 text-xs">${list.map(item).join('')}</div>`;
  return `
    ${grid(related.concat(chosenExtra))}
    ${showAll && rest.length ? `<p class="text-[11px] font-semibold text-slate-500 mt-3 mb-1">Other ${kind === 'tests' ? 'tests' : 'scans'}</p>${grid(rest)}` : ''}
    ${rest.length ? `<button type="button" onclick="toggleShowAllOrders()" class="mt-2 text-[11px] font-bold text-blue-600 hover:underline">${showAll ? 'Show fewer' : `Show all ${kind === 'tests' ? 'tests' : 'scans'} (+${rest.length} more)`}</button>` : ''}`;
}

function render() {
  const appEl = document.getElementById('app');
  if (!appEl) return;

  // 1. LOGIN SCREEN (full-screen, fluid & responsive: mobile, tablet, laptop, desktop, TV)
  if (!state.isLoggedIn) {
    const isPatient = state.userRole === 'patient';
    appEl.innerHTML = `
      <div class="login-screen">

        <!-- Left Branding (top banner on phones/tablets, left half on laptops/desktops) -->
        <section class="login-brand">
          <div class="login-blob login-blob-1"></div>
          <div class="login-blob login-blob-2"></div>

          <div class="login-brand-inner">
            <div>
              <div class="flex items-center gap-3 mb-4 lg:mb-8">
                <div class="login-logo">
                  <i data-lucide="heart-pulse" class="login-logo-icon"></i>
                </div>
                <h1 class="login-title">Satya Multi-Speciality Hospital</h1>
              </div>
              <p class="login-desc">
                Integrated Multi-Specialty Hospital System with automated AI triage, surgery routing, pharmacy, and real-time UPI billing.
              </p>
            </div>

            <div class="login-quote">
              "Wherever the art of Medicine is loved, there is also a love of Humanity."
              <span class="block mt-2 text-right not-italic font-bold text-cyan-300">— Hippocrates</span>
            </div>

            <div class="login-meta">
              <span>24/7 Helpline: +91 1800-456-7890</span>
              <span>v4.5 Connected</span>
            </div>
          </div>
        </section>

        <!-- Right Form -->
        <section class="login-form-wrap">
          <div class="login-form-inner">
            <div class="flex flex-wrap justify-between items-center gap-3 mb-6 lg:mb-8">
              <div class="min-w-0">
                <h2 class="login-heading">Hospital Portal Login</h2>
                <p class="login-sub">Sign in to manage appointments &amp; records</p>
              </div>
              <a href="admin.html" class="text-xs font-semibold text-indigo-600 hover:underline shrink-0">Hospital staff? Admin login &rarr;</a>
            </div>

            <form onsubmit="handleLoginSubmit(event)" class="space-y-4 lg:space-y-5">
              <div>
                <label class="login-label">${isPatient ? 'Patient Name' : 'Admin Username'}</label>
                <input type="text" name="name" required autocomplete="off" placeholder="${isPatient ? 'Your Name' : 'admin_desk'}" value="${state.loginDraft.name}" oninput="state.loginDraft.name=this.value" class="login-input" />
              </div>

              <div>
                <label class="login-label">Mobile Number</label>
                <input type="tel" name="phone" required inputmode="numeric" autocomplete="off" placeholder="+91 " value="${state.loginDraft.phone}" oninput="state.loginDraft.phone=this.value" class="login-input" />
              </div>

              <button type="submit" class="login-submit">
                Access Portal
              </button>
            </form>
          </div>
        </section>

      </div>
    `;
    lucide.createIcons();
    return;
  }

  // 2. MAIN APPLICATION PORTAL
  const activePatientBill = state.billing.find(b => b.patientId === state.selectedBillingPatientId) || state.billing[0];
  const billSubtotal = getBillSubtotal(activePatientBill);
  const billDiscount = getBillDiscount(activePatientBill);
  const billTotal = getBillTotal(activePatientBill);

  const emptyMsg = (text) => `<p class="text-xs text-slate-400 italic py-4 text-center">${text}</p>`;
  const emptyCard = (title, text) => `
    <div class="bg-white rounded-2xl shadow-xs border p-8 sm:p-12 text-center">
      <div class="text-4xl mb-3">🗂️</div>
      <h3 class="font-bold text-slate-800 text-sm mb-1">${title}</h3>
      <p class="text-xs text-slate-500">${text}</p>
    </div>`;
  const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
  const payBtnLabel = state.paymentBusy ? 'Processing…'
    : activePatientBill?.paymentMethod === 'Cash' ? `Collect ${inr(billTotal)} Cash`
    : activePatientBill?.paymentMethod === 'Card (Razorpay)' ? `Pay ${inr(billTotal)} by Card`
    : activePatientBill?.paymentMethod === 'UPI QR' ? `Confirm ${inr(billTotal)} UPI Payment`
    : 'Select a payment method';

  const reportPatient = state.patients.find(p => p.id === state.selectedReportPatientId) || state.patients[0];
  const reportBill = state.billing.find(b => b.patientId === reportPatient?.id);
  const reportBillSubtotal = getBillSubtotal(reportBill);
  const reportBillDiscount = getBillDiscount(reportBill);
  const reportBillTotal = getBillTotal(reportBill);

  appEl.innerHTML = `
    <!-- Sticky Header & Ticker -->
    <header class="bg-blue-950/95 backdrop-blur border-b border-white/10 sticky top-0 z-30 shadow-lg">
      <div class="bg-black/25 text-blue-100 text-xs py-1.5 px-3 sm:px-6 overflow-hidden flex items-center">
        <span class="font-bold text-cyan-400 mr-4 shrink-0">NETWORK HOSPITALS:</span>
        <div class="animate-marquee space-x-8 text-slate-300">
          <span>🏥 St. Jude Super Specialty</span>
          <span>🏥 Apollo Apex Medical Center</span>
          <span>🏥 Fortis Heart Institute</span>
          <span>🏥 AIIMS Referral Hub</span>
        </div>
      </div>

      <div class="page-container py-3 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2 sm:gap-3 shrink-0">
          <div class="p-2 bg-blue-600 text-white rounded-xl">
            <i data-lucide="heart-pulse" class="w-6 h-6"></i>
          </div>
          <div>
            <h1 class="text-lg font-black text-white">Satya <span class="text-cyan-300">Multi-Speciality Hospital</span></h1>
            <p class="text-[10px] text-blue-400 hidden sm:block">Patient Console</p>
          </div>
        </div>

        <!-- Nav Tabs 1 to 7 -->
        <nav class="hidden xl:flex gap-1 bg-white/10 p-1 rounded-xl text-xs 2xl:text-sm font-semibold">
          <button onclick="switchTab(1)" class="px-3 py-1.5 rounded-lg ${state.activeTab === 1 ? 'bg-white text-blue-600 shadow-xs font-bold' : 'text-blue-100 hover:text-white'}">1. Appointment</button>
          <button onclick="switchTab(2)" class="px-3 py-1.5 rounded-lg ${state.activeTab === 2 ? 'bg-white text-blue-600 shadow-xs font-bold' : 'text-blue-100 hover:text-white'}">2. Doctors</button>
          <button onclick="switchTab(3)" class="px-3 py-1.5 rounded-lg ${state.activeTab === 3 ? 'bg-white text-blue-600 shadow-xs font-bold' : 'text-blue-100 hover:text-white'}">3. Surgery</button>
          <button onclick="switchTab(4)" class="px-3 py-1.5 rounded-lg ${state.activeTab === 4 ? 'bg-white text-blue-600 shadow-xs font-bold' : 'text-blue-100 hover:text-white'}">4. Services</button>
          <button onclick="switchTab(5)" class="px-3 py-1.5 rounded-lg ${state.activeTab === 5 ? 'bg-white text-blue-600 shadow-xs font-bold' : 'text-blue-100 hover:text-white'}">5. Pharmacy</button>
          <button onclick="switchTab(6)" class="px-3 py-1.5 rounded-lg ${state.activeTab === 6 ? 'bg-white text-blue-600 shadow-xs font-bold' : 'text-blue-100 hover:text-white'}">6. Billing</button>
          <button onclick="switchTab(7)" class="px-3 py-1.5 rounded-lg ${state.activeTab === 7 ? 'bg-white text-blue-600 shadow-xs font-bold' : 'text-blue-100 hover:text-white'}">7. Reports</button>
        </nav>

        <div class="flex items-center gap-2 sm:gap-3 text-xs min-w-0">
          <div class="text-right min-w-0">
            <span class="font-bold text-white block truncate max-w-[7rem] sm:max-w-[14rem]">${state.user.name}</span>
            <span class="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded uppercase font-semibold">${state.userRole}</span>
          </div>
          <button onclick="logout()" title="Log out" class="p-2 text-blue-200 hover:text-red-300">
            <i data-lucide="log-out" class="w-5 h-5"></i>
          </button>
        </div>
      </div>

      <!-- Mobile / Tablet / small-laptop Nav (scrollable, shows section names) -->
      <div class="xl:hidden flex overflow-x-auto no-scrollbar bg-black/20 py-2 px-3 sm:px-6 gap-2 text-xs sm:text-sm border-t border-white/10">
        ${['Appointment','Doctors','Surgery','Services','Pharmacy','Billing','Reports'].map((label, i) => `
          <button onclick="switchTab(${i + 1})" class="px-3 sm:px-4 py-1.5 rounded-lg whitespace-nowrap shrink-0 ${state.activeTab === i + 1 ? 'bg-white text-blue-700 font-bold shadow-xs' : 'bg-white/10 text-blue-100'}">${i + 1}. ${label}</button>
        `).join('')}
      </div>
    </header>

    <!-- Main Body Content -->
    <main class="flex-1 page-container w-full py-4 sm:py-6 space-y-4 sm:space-y-6">

      <!-- TAB 1: APPOINTMENT -->
      ${state.activeTab === 1 ? `
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          <div class="lg:col-span-2 bg-white rounded-2xl shadow-xs border p-4 sm:p-6 min-w-0">
            <h2 class="text-base sm:text-lg font-bold text-slate-800 mb-4 pb-2 border-b">1. Patient Appointment & AI Doctor Recommender</h2>

            <form onsubmit="handleAppointmentSubmit(event)" class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Patient Full Name *</label>
                  <input type="text" id="apptName" required placeholder="Patient Name" value="${state.appointmentForm.name}" onchange="state.appointmentForm.name=this.value" class="w-full px-3.5 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
                  <input type="tel" id="apptPhone" required placeholder="+91 " value="${state.appointmentForm.phone}" onchange="state.appointmentForm.phone=this.value" class="w-full px-3.5 py-2 border rounded-lg text-sm" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Email (Optional)</label>
                  <input type="email" value="${state.appointmentForm.email}" onchange="state.appointmentForm.email=this.value" class="w-full px-3.5 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Date of Birth</label>
                  <input type="date" id="apptDob" max="${new Date().toISOString().split('T')[0]}" value="${state.appointmentForm.dob}" onchange="handleDobChange(this.value)" oninput="handleDobChange(this.value)" class="w-full px-3.5 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Age & Blood Group</label>
                  <div class="flex space-x-2">
                    <input type="number" id="apptAge" min="0" max="120" placeholder="Age" value="${state.appointmentForm.age}" onchange="state.appointmentForm.age=this.value" class="w-1/2 px-3 py-2 border rounded-lg text-sm" />
                    <select onchange="state.appointmentForm.bloodGroup=this.value" class="w-1/2 px-3 py-2 border rounded-lg text-sm">
                      ${['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+'].map(bg => `<option value="${bg}" ${state.appointmentForm.bloodGroup === bg ? 'selected' : ''}>${bg}</option>`).join('')}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Symptoms / Medical Problem</label>
                <textarea id="apptProblem" rows="3" placeholder="Describe symptoms (e.g. eye strain, bone crack, chest pain, rash)..." onchange="state.appointmentForm.problem=this.value" class="w-full px-3.5 py-2 border rounded-lg text-sm">${state.appointmentForm.problem}</textarea>
              </div>

              <div class="bg-indigo-50 border border-indigo-200 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span class="text-xs font-bold text-indigo-900 block">AI Doctor Matching Engine</span>
                  <span class="text-xs text-indigo-700">${state.aiMatchReason || 'Analyzes symptoms against doctor database automatically.'}</span>
                </div>
                <button type="button" onclick="triggerAiMatch()" class="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow shrink-0">
                  AI Match Doctor
                </button>
              </div>

              ${state.appointmentForm.suggestedDoctor ? `
                <div class="bg-emerald-50 border border-emerald-200 p-3 rounded-lg text-xs flex flex-wrap justify-between items-center gap-2 text-emerald-800">
                  <span>Matched Doctor: <strong>${state.appointmentForm.suggestedDoctor}</strong></span>
                  <span class="font-bold">OP Fee ₹500 (Auto-Added to Billing)</span>
                </div>
              ` : ''}

              <button type="submit" class="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow">
                Book Consultation & Add ₹500 OP Fee to Billing
              </button>
            </form>
          </div>

          <!-- Queue View -->
          <div class="bg-white rounded-2xl shadow-xs border p-4 sm:p-6">
            <h3 class="font-bold text-slate-800 text-sm mb-4">Live Patient Queue</h3>
            <div class="space-y-3">
              ${!state.consultations.length ? emptyMsg('No patients in the queue yet. Book an appointment to begin.') : ''}${state.consultations.map((c, i) => `
                <div class="p-3 bg-slate-50 rounded-xl border text-xs space-y-1">
                  <div class="flex justify-between gap-2 font-bold text-slate-800">
                    <span>${i + 1}. ${c.patientName}</span>
                    <span class="px-2 py-0.5 rounded ${c.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">${c.status}</span>
                  </div>
                  <p class="text-slate-500">Doctor: ${c.doctorName}</p>
                  <p class="text-slate-600 italic">"${c.problem}"</p>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      ` : ''}

      <!-- TAB 2: DOCTORS -->
      ${state.activeTab === 2 ? `
        <div class="space-y-6">
          <h2 class="text-lg font-bold text-white">2. Doctors Section</h2>
          
          <!-- Tab A: Doctor Directory -->
          <div class="bg-white rounded-2xl shadow-xs border p-4 sm:p-6">
            <h3 class="font-bold text-slate-800 text-sm mb-4">Tab A: Multi-Specialty Doctors List</h3>
            <div class="${DOCTOR_GRID}">
              ${INITIAL_DOCTORS.slice(0, doctorCols()).map(doctorCardHtml).join('')}
            </div>
            ${INITIAL_DOCTORS.length > doctorCols() ? viewAllBtn(`View All Doctors (${INITIAL_DOCTORS.length})`, 'openViewAll(\'doctors\')') : ''}
          </div>

          <!-- Tab B: Consultations & Check-In Drawer Trigger -->
          <div class="bg-white rounded-2xl shadow-xs border p-4 sm:p-6">
            <h3 class="font-bold text-slate-800 text-sm mb-4">Tab B: Consultant Doctor Check-In Portal</h3>
            <div class="divide-y">
              ${!state.consultations.length ? emptyMsg('No patients waiting for check-in.') : ''}${state.consultations.map(c => `
                <div class="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <h4 class="font-bold text-slate-800">${c.patientName} <span class="text-slate-400 font-normal">(${c.patientId})</span></h4>
                    <p class="text-slate-600">Doctor: ${c.doctorName}</p>
                    <p class="text-slate-500 italic">Symptom: ${c.problem}</p>
                  </div>
                  <div>
                    ${c.status === 'Completed' ? `
                      <span class="px-3 py-1 bg-emerald-100 text-emerald-700 font-bold rounded-lg">Checked In / Diagnosis Saved</span>
                    ` : `
                      <button onclick="openCheckInModal('${c.id}')" class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow">Check In Patient</button>
                    `}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      ` : ''}

      <!-- TAB 3: SURGERY -->
      ${state.activeTab === 3 ? `
        <div class="space-y-6">
          <h2 class="text-lg font-bold text-white">3. Surgery Section</h2>

          <!-- Tab A: Surgeons List -->
          <div class="bg-white rounded-2xl shadow-xs border p-4 sm:p-6">
            <h3 class="font-bold text-slate-800 text-sm mb-4">Tab A: Specialist Surgeons</h3>
            <div class="${SURGEON_GRID}">
              ${INITIAL_SURGEONS.slice(0, surgeonCols()).map(surgeonCardHtml).join('')}
            </div>
            ${INITIAL_SURGEONS.length > surgeonCols() ? viewAllBtn(`View All Surgeons (${INITIAL_SURGEONS.length})`, 'openViewAll(\'surgeons\')') : ''}
          </div>

          <!-- Tab B: Surgery Queue -->
          <div class="bg-white rounded-2xl shadow-xs border p-4 sm:p-6">
            <h3 class="font-bold text-slate-800 text-sm mb-4">Tab B: Suggested Surgeries & Action Queue</h3>
            <div class="divide-y">
              ${!state.surgeries.length ? emptyMsg('No surgeries scheduled.') : ''}${state.surgeries.map(s => `
                <div class="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <h4 class="font-bold text-slate-800 text-sm">${s.surgeryName}</h4>
                    <p class="text-slate-600">Patient: <strong>${s.patientName}</strong> (${s.age} Yrs)</p>
                    <p class="text-slate-500">Doctor: ${s.doctorName} | Date: ${s.date}</p>
                    ${s.surgeonName
                      ? `<p class="text-indigo-600 font-medium">Surgeon: ${s.surgeonName}${s.surgeonSpecialty ? ` (${s.surgeonSpecialty})` : ''}</p>`
                      : `<p class="text-amber-700 font-medium">Surgeon: the related surgeon will be assigned when you perform the surgery</p>`}
                    <p class="font-bold text-blue-600 mt-1">Amount: ₹${s.amount.toLocaleString()}</p>
                  </div>

                  <div class="flex flex-wrap items-center gap-2 sm:gap-3">
                    <span class="px-2.5 py-1 ${s.eligible ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'} font-bold rounded">
                      ${s.eligible ? '18+ Eligible' : 'Underage Alert'}
                    </span>
                    ${s.status === 'Completed' ? `
                      <span class="px-3 py-1.5 bg-slate-100 text-slate-600 font-bold rounded-lg">Surgery Performed</span>
                    ` : `
                      <button onclick="performSurgery('${s.id}')" class="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow">Perform Surgery</button>
                    `}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      ` : ''}

      <!-- TAB 4: SERVICES -->
      ${state.activeTab === 4 ? `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <!-- Blood Tests -->
          <div class="bg-white rounded-2xl shadow-xs border p-4 sm:p-6">
            <h3 class="font-bold text-slate-800 text-sm mb-4">Tab A: Blood Tests & Pathology</h3>
            <div class="space-y-3">
              ${!state.services.bloodTests.length ? emptyMsg('No blood tests ordered yet.') : ''}${state.services.bloodTests.map(b => `
                <div class="p-3.5 bg-slate-50 rounded-xl border flex flex-wrap justify-between items-center gap-2 text-xs">
                  <div>
                    <h4 class="font-bold text-slate-800">${b.testName}</h4>
                    <p class="text-slate-500">Patient: ${b.patientName}</p>
                    <p class="font-bold text-slate-700 mt-1">₹${b.amount}</p>
                  </div>
                  ${b.paid ? `
                    <span class="text-emerald-600 font-bold bg-emerald-50 px-2.5 py-1 rounded">Paid to Billing</span>
                  ` : `
                    <button onclick="markServicePaid('blood', '${b.id}')" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow">Pay It</button>
                  `}
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Scanning Tests -->
          <div class="bg-white rounded-2xl shadow-xs border p-4 sm:p-6">
            <h3 class="font-bold text-slate-800 text-sm mb-4">Tab B: Scanning & Radiology</h3>
            <div class="space-y-3">
              ${!state.services.scans.length ? emptyMsg('No scans ordered yet.') : ''}${state.services.scans.map(s => `
                <div class="p-3.5 bg-slate-50 rounded-xl border flex flex-wrap justify-between items-center gap-2 text-xs">
                  <div>
                    <h4 class="font-bold text-slate-800">${s.testName}</h4>
                    <p class="text-slate-500">Patient: ${s.patientName}</p>
                    <p class="font-bold text-slate-700 mt-1">₹${s.amount}</p>
                  </div>
                  ${s.paid ? `
                    <span class="text-emerald-600 font-bold bg-emerald-50 px-2.5 py-1 rounded">Paid to Billing</span>
                  ` : `
                    <button onclick="markServicePaid('scan', '${s.id}')" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow">Pay It</button>
                  `}
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      ` : ''}

      <!-- TAB 5: PHARMACY -->
      ${state.activeTab === 5 ? `
        <div class="bg-white rounded-2xl shadow-xs border p-4 sm:p-6">
          <h3 class="font-bold text-slate-800 text-base mb-4">5. Pharmacy & Prescribed Medicines</h3>
          <div class="divide-y">
            ${!state.pharmacy.length ? emptyMsg('No medicines prescribed yet.') : ''}${state.pharmacy.map(p => `
              <div class="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <h4 class="font-bold text-slate-800 text-sm">${p.medicineName}</h4>
                  <p class="text-slate-600">Patient: <strong>${p.patientName}</strong></p>
                  <p class="text-slate-500">Prescribed By: ${p.doctorName}</p>
                  <p class="font-bold text-emerald-700 mt-1">Amount: ₹${p.amount}</p>
                </div>
                <div>
                  ${p.paid ? `
                    <span class="px-3 py-1 bg-emerald-100 text-emerald-700 font-bold rounded-lg">Added to Billing</span>
                  ` : `
                    <button onclick="markPharmacyPaid('${p.id}')" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow">Pay It</button>
                  `}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- TAB 6: BILLING -->
      ${state.activeTab === 6 && !state.billing.length ? emptyCard('No bills yet', 'Bills appear here once a patient books an appointment.') : ''}
      ${state.activeTab === 6 && state.billing.length ? `
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          <div class="bg-white rounded-2xl shadow-xs border p-4">
            <h3 class="font-bold text-slate-800 text-xs uppercase mb-3">Select Patient Bill</h3>
            <div class="space-y-1">
              ${state.billing.map(b => `
                <button onclick="state.selectedBillingPatientId='${b.patientId}'; render();" class="w-full text-left p-3 rounded-xl text-xs ${state.selectedBillingPatientId === b.patientId ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200' : 'hover:bg-slate-50 text-slate-700'}">
                  <div class="flex justify-between">
                    <span>${b.patientName}</span>
                    <span class="text-slate-400 text-[10px]">${b.patientId}</span>
                  </div>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="lg:col-span-2 bg-white rounded-2xl shadow-xs border p-4 sm:p-6 flex flex-col justify-between min-w-0">
            <div>
              <div class="flex flex-wrap justify-between gap-3 pb-4 border-b">
                <div>
                  <h2 class="text-lg sm:text-xl font-black text-slate-800">Satya Multi-Speciality Hospital Invoice</h2>
                  <p class="text-xs text-slate-500">Patient: <strong>${activePatientBill?.patientName}</strong></p>
                </div>
                <div class="text-right">
                  <span class="px-2.5 py-1 rounded text-xs font-bold block ${activePatientBill?.paidStatus ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">
                    ${activePatientBill?.paidStatus ? 'PAID IN FULL' : 'PENDING'}
                  </span>
                  ${activePatientBill?.paymentMethod ? `
                    <span class="text-[10px] text-slate-500 font-semibold mt-1 block">${activePatientBill.paidStatus ? 'Paid via' : 'Selected:'} ${activePatientBill.paymentMethod}</span>
                  ` : ''}
                </div>
              </div>

              <div class="my-6 space-y-3 text-xs">
                <div class="flex justify-between py-1.5 border-b"><span class="text-slate-600">OP Consultation Fee</span><span class="font-semibold">₹${activePatientBill?.opFee || 0}</span></div>
                <div class="flex justify-between py-1.5 border-b"><span class="text-slate-600">Surgery Fees</span><span class="font-semibold">₹${activePatientBill?.surgeryFee || 0}</span></div>
                <div class="flex justify-between py-1.5 border-b"><span class="text-slate-600">Blood Test Fees</span><span class="font-semibold">₹${activePatientBill?.bloodFee || 0}</span></div>
                <div class="flex justify-between py-1.5 border-b"><span class="text-slate-600">Scan Fees</span><span class="font-semibold">₹${activePatientBill?.scanFee || 0}</span></div>
                <div class="flex justify-between py-1.5 border-b"><span class="text-slate-600">Pharmacy Fees</span><span class="font-semibold">₹${activePatientBill?.pharmacyFee || 0}</span></div>
                
                ${billDiscount > 0 ? `
                <div class="flex justify-between py-1.5 border-b font-semibold"><span class="text-slate-600">Subtotal</span><span>₹${billSubtotal.toLocaleString('en-IN')}</span></div>
                <div class="flex justify-between py-2 px-3 rounded-lg bg-emerald-50 text-emerald-700 font-bold"><span>🎉 Discount (${DISCOUNT_PERCENT}% off for bills ₹${DISCOUNT_THRESHOLD.toLocaleString('en-IN')}+)</span><span>− ₹${billDiscount.toLocaleString('en-IN')}</span></div>` : (billSubtotal > 0 && !activePatientBill?.paidStatus ? `
                <p class="text-[11px] text-slate-400">${billSubtotal < DISCOUNT_THRESHOLD ? `Get ${DISCOUNT_PERCENT}% off on bills of ₹${DISCOUNT_THRESHOLD.toLocaleString('en-IN')} or more.` : ''}</p>` : '')}
                <div class="flex justify-between py-3 text-sm font-bold text-slate-900 border-t-2">
                  <span>Total Amount Payable</span>
                  <span class="text-blue-600">₹${billTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>

              ${activePatientBill?.paidStatus ? `
                <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-xs text-emerald-800 space-y-1">
                  <div class="font-bold text-sm">✔ Payment received — ${inr(activePatientBill.amountPaid || billTotal)}</div>
                  <div>Method: <strong>${activePatientBill.paymentMethod}</strong></div>
                  ${activePatientBill.paymentId ? `<div>Razorpay Payment ID: <span class="font-mono font-semibold break-all">${activePatientBill.paymentId}</span></div>` : ''}
                  ${activePatientBill.cashReceived != null ? `<div>Cash received: <strong>${inr(activePatientBill.cashReceived)}</strong> · Change returned: <strong>${inr(activePatientBill.changeReturned)}</strong></div>` : ''}
                  ${activePatientBill.paidAt ? `<div>Paid on: ${new Date(activePatientBill.paidAt).toLocaleString('en-IN')}</div>` : ''}
                </div>
              ` : `
                <div class="space-y-2">
                  <label class="block text-xs font-bold text-slate-700">Payment Method</label>
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
                    <button ${state.paymentBusy ? 'disabled' : ''} onclick="setPaymentMethod('${activePatientBill?.patientId}', 'Cash')" class="py-2.5 text-xs font-bold rounded-xl border transition disabled:opacity-60 ${activePatientBill?.paymentMethod === 'Cash' ? 'bg-blue-600 text-white border-blue-600 shadow' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}">💵 Cash</button>
                    <button ${state.paymentBusy ? 'disabled' : ''} onclick="setPaymentMethod('${activePatientBill?.patientId}', 'Card (Razorpay)')" class="py-2.5 text-xs font-bold rounded-xl border transition disabled:opacity-60 ${activePatientBill?.paymentMethod === 'Card (Razorpay)' ? 'bg-blue-600 text-white border-blue-600 shadow' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}">💳 Card (Razorpay)</button>
                    <button ${state.paymentBusy ? 'disabled' : ''} onclick="setPaymentMethod('${activePatientBill?.patientId}', 'UPI QR')" class="py-2.5 text-xs font-bold rounded-xl border transition disabled:opacity-60 ${activePatientBill?.paymentMethod === 'UPI QR' ? 'bg-blue-600 text-white border-blue-600 shadow' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}">📱 UPI QR Code</button>
                  </div>
                  <p class="text-[11px] text-slate-500">Card payments open Razorpay Checkout and are <strong>confirmed automatically</strong> once the payment succeeds. For cash, enter the amount received and the change is calculated for you.</p>
                </div>
              `}
            </div>

            <div class="mt-8 pt-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div class="flex gap-2">
                <button onclick="window.print()" class="px-3 py-2 bg-slate-100 rounded-lg">Print Bill</button>
                <button onclick="downloadBillPdf('${activePatientBill?.patientId}')" class="px-3 py-2 bg-slate-100 rounded-lg">Download PDF</button>
              </div>
${activePatientBill?.paidStatus ? `
                <span class="px-6 py-3 sm:py-2.5 bg-emerald-100 text-emerald-700 font-bold rounded-xl text-center">✔ Paid ${inr(billTotal)}</span>
              ` : `
                <button ${(state.paymentBusy || !activePatientBill?.paymentMethod) ? 'disabled' : ''} onclick="confirmBillingPayment('${activePatientBill?.patientId}')" class="px-6 py-3 sm:py-2.5 bg-emerald-600 text-white font-bold rounded-xl shadow disabled:opacity-50 disabled:cursor-not-allowed">${payBtnLabel}</button>
              `}
            </div>
          </div>
        </div>
      ` : ''}

      <!-- TAB 7: REPORTS -->
      ${state.activeTab === 7 && !state.patients.length ? emptyCard('No patient records yet', 'Medical records appear here once a patient is registered.') : ''}
      ${state.activeTab === 7 && state.patients.length ? `
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          <div class="bg-white rounded-2xl shadow-xs border p-4">
            <h3 class="font-bold text-slate-800 text-xs uppercase mb-3">Select Patient File</h3>
            <div class="space-y-1">
              ${state.patients.map(p => `
                <button onclick="state.selectedReportPatientId='${p.id}'; render();" class="w-full text-left p-3 rounded-xl text-xs ${state.selectedReportPatientId === p.id ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-200' : 'hover:bg-slate-50 text-slate-700'}">
                  <div class="flex justify-between">
                    <span>${p.name}</span>
                    <span class="text-slate-400 text-[10px]">${p.id}</span>
                  </div>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="lg:col-span-2 bg-white rounded-2xl shadow-xs border p-4 sm:p-8 space-y-6">
            <div class="border-b-2 pb-4 flex flex-wrap justify-between items-end gap-2">
              <div>
                <h2 class="text-lg sm:text-xl font-black text-slate-900">Satya Single Medical Record</h2>
                <p class="text-xs text-slate-500">Unified Electronic Health Report</p>
              </div>
              <span class="text-xs font-mono text-slate-400">EHR-${reportPatient?.id}</span>
            </div>

            <div class="bg-slate-50 p-4 rounded-xl border grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div><span class="text-slate-400 block text-[10px]">Name</span><strong class="text-slate-800">${reportPatient?.name}</strong></div>
              <div><span class="text-slate-400 block text-[10px]">Age/Blood</span><strong class="text-slate-800">${reportPatient?.age} Yrs / ${reportPatient?.bloodGroup}</strong></div>
              <div><span class="text-slate-400 block text-[10px]">Phone</span><strong class="text-slate-800">${reportPatient?.phone}</strong></div>
              <div><span class="text-slate-400 block text-[10px]">Doctor</span><strong class="text-indigo-600">${reportPatient?.doctorAssigned}</strong></div>
            </div>

            <div class="space-y-3 text-xs">
              <div class="p-3 border rounded-xl">
                <h4 class="font-bold text-slate-800 mb-1">Doctor Diagnosis</h4>
                <p class="text-slate-600">${reportPatient?.problem}</p>
              </div>

              <div class="p-3 border rounded-xl">
                <h4 class="font-bold text-slate-800 mb-1">Lab Tests & Imaging</h4>
                <p class="text-slate-600">${state.services.bloodTests.concat(state.services.scans).filter(x => x.patientName === reportPatient?.name).map(x => x.testName).join(', ') || 'None recorded'}</p>
              </div>

              <div class="p-3 border rounded-xl">
                <h4 class="font-bold text-slate-800 mb-1">Prescribed Medicines</h4>
                <p class="text-slate-600">${state.pharmacy.filter(x => x.patientName === reportPatient?.name).map(x => x.medicineName).join('; ') || 'None issued'}</p>
              </div>

              <div class="p-3 border rounded-xl">
                <div class="flex flex-wrap justify-between items-center gap-2 mb-2">
                  <h4 class="font-bold text-slate-800">Billing</h4>
                  ${reportBill?.paidStatus
                    ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">PAID · ${reportBill.paymentMethod || ''}</span>`
                    : `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold">PAYMENT PENDING</span>`}
                </div>
                <div class="space-y-1 text-slate-600">
                  <div class="flex justify-between"><span>OP Consultation Fee</span><span>${inr(reportBill?.opFee)}</span></div>
                  <div class="flex justify-between"><span>Surgery Fees</span><span>${inr(reportBill?.surgeryFee)}</span></div>
                  <div class="flex justify-between"><span>Blood Test Fees</span><span>${inr(reportBill?.bloodFee)}</span></div>
                  <div class="flex justify-between"><span>Scan Fees</span><span>${inr(reportBill?.scanFee)}</span></div>
                  <div class="flex justify-between"><span>Pharmacy Fees</span><span>${inr(reportBill?.pharmacyFee)}</span></div>
                  ${reportBillDiscount > 0 ? `<div class="flex justify-between border-t pt-1.5 mt-1"><span>Subtotal</span><span>${inr(reportBillSubtotal)}</span></div>
                  <div class="flex justify-between text-emerald-700 font-semibold"><span>Discount (${DISCOUNT_PERCENT}%)</span><span>− ${inr(reportBillDiscount)}</span></div>` : ''}
                  <div class="flex justify-between border-t pt-1.5 mt-1 font-bold text-slate-900"><span>Total</span><span>${inr(reportBillTotal)}</span></div>
                </div>
                ${reportBill?.paidAt ? `<p class="text-[10px] text-slate-400 mt-2">Paid on ${new Date(reportBill.paidAt).toLocaleString('en-IN')}</p>` : ''}
              </div>
            </div>

            <div class="pt-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <span class="text-slate-400"> Satya Multi-Speciality Hospital Unified PDF</span>
              <div class="flex gap-2">
                <button onclick="window.print()" class="px-4 py-2.5 bg-slate-100 rounded-xl font-semibold">Print Report &amp; Bill</button>
                <button onclick="downloadReportPdf('${reportPatient?.id}')" class="px-6 py-2.5 bg-blue-600 text-white font-bold rounded-xl shadow">Download PDF</button>
              </div>
            </div>
          </div>
        </div>
      ` : ''}

    </main>

    <!-- CHECK-IN MODAL DRAWER -->
    ${state.activeCheckInModal ? `
      <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex justify-end">
        <div class="w-full sm:max-w-lg bg-white h-full p-4 sm:p-6 shadow-2xl overflow-y-auto flex flex-col justify-between modal-safe">
          <div class="space-y-4">
            <div class="flex justify-between items-center pb-3 border-b">
              <div>
                <h3 class="font-bold text-slate-800 text-base">Doctor Diagnosis & Route Orders</h3>
                <p class="text-xs text-slate-500">Patient: <strong>${state.activeCheckInModal.patientName}</strong></p>
              </div>
              <button onclick="state.activeCheckInModal=null; render();" class="text-slate-400 hover:text-slate-700 font-bold">✕</button>
            </div>

            <div>
              <div class="flex flex-wrap justify-between items-center gap-2 mb-1">
                <label class="block text-xs font-semibold text-slate-700">Doctor Clinical Notes <span class="font-normal text-slate-400">(AI-drafted · please review)</span></label>
                <div class="flex items-center gap-2">
                  ${state.activeCheckInModal.notesAI ? '<span class="text-[10px] text-indigo-600 font-bold">✨ AI Generated</span>' : ''}
                  <button type="button" onclick="regenerateClinicalNotes()" class="text-[10px] px-2 py-1 rounded-md bg-indigo-50 text-indigo-700 font-bold border border-indigo-200 hover:bg-indigo-100">↻ Regenerate</button>
                </div>
              </div>
              <textarea rows="12" onchange="state.activeCheckInModal.notes=this.value; state.activeCheckInModal.notesAI=false;" class="w-full px-3 py-2 border rounded-lg text-sm leading-relaxed">${state.activeCheckInModal.notes}</textarea>
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Order Lab / Blood Tests ${state.activeCheckInModal.orders?.topics?.length ? `<span class="font-normal text-indigo-600">· related to ${state.activeCheckInModal.orders.topics.join(' + ')} problem</span>` : ''}</label>
              ${orderChecklistHtml('tests', state.activeCheckInModal.testsOrdered, state.activeCheckInModal.orders?.tests || [], state.activeCheckInModal.orders?.allTests || [], state.activeCheckInModal.showAllOrders)}
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Order Scans / Imaging ${state.activeCheckInModal.orders?.topics?.length ? `<span class="font-normal text-indigo-600">· related to ${state.activeCheckInModal.orders.topics.join(' + ')} problem</span>` : ''}</label>
              ${orderChecklistHtml('scans', state.activeCheckInModal.scansOrdered, state.activeCheckInModal.orders?.scans || [], state.activeCheckInModal.orders?.allScans || [], state.activeCheckInModal.showAllOrders)}
            </div>

            <div>
              <div class="flex justify-between items-center mb-1">
                <label class="block text-xs font-semibold text-slate-700">Prescribe Medicines (AI Auto-Filled)</label>
                <span class="text-[10px] text-indigo-600 font-bold">AI Suggested</span>
              </div>
              <input type="text" value="${state.activeCheckInModal.medicinesText}" onchange="state.activeCheckInModal.medicinesText=this.value" class="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>

            <div class="bg-red-50 border border-red-200 p-3 rounded-xl space-y-2 text-xs">
              <label class="flex items-center space-x-2 cursor-pointer">
                <input type="checkbox" ${state.activeCheckInModal.isEmergencySurgery ? 'checked' : ''} onchange="toggleSurgeryRoute(this.checked)" />
                <span class="font-bold text-red-800">Route to Surgery (Emergency)</span>
              </label>
              ${state.activeCheckInModal.isEmergencySurgery ? (() => {
                const m = state.activeCheckInModal;
                const sg = INITIAL_SURGEONS.find(x => x.id === m.surgeonId);
                return `
                <input type="text" value="${m.surgeryName}" onchange="state.activeCheckInModal.surgeryName=this.value" class="w-full px-3 py-1.5 border border-red-300 rounded text-xs mt-1" />

                <div class="bg-indigo-50 border border-indigo-200 p-3 rounded-xl flex flex-col gap-2">
                  <div class="flex justify-between items-center gap-2">
                    <div>
                      <span class="text-xs font-bold text-indigo-900 block">AI Surgeon Matching Engine</span>
                      <span class="text-[11px] text-indigo-700">${m.surgeonBusy ? 'Matching surgeon...' : (m.surgeonReason || 'Analyzes the problem against the surgeon database.')}</span>
                    </div>
                    <button type="button" onclick="matchSurgeonByAI()" class="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold rounded-lg shadow shrink-0">AI Match Surgeon</button>
                  </div>
                  ${sg ? `
                    <div class="bg-emerald-50 border border-emerald-200 p-2.5 rounded-lg text-[11px] flex flex-wrap justify-between items-center gap-2 text-emerald-800">
                      <span>Suggested Surgeon: <strong>${sg.name}</strong> <span class="text-emerald-600">(${sg.specialty})</span></span>
                      <span class="font-bold">Surgery Fee ₹${Number(sg.fee).toLocaleString('en-IN')}</span>
                    </div>` : ''}
                  ${sg ? '' : '<p class="text-[11px] text-amber-700 font-medium">No surgeon found for this problem in the records.</p>'}
                </div>`;
              })() : ''}
            </div>
          </div>

          <button onclick="saveCheckInModal()" class="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow mt-6">
            Save Diagnosis & Auto-Route Orders
          </button>
        </div>
      </div>
    ` : ''}

    <!-- VIEW ALL: doctors / surgeons -->
    ${state.viewAll === 'doctors' ? viewAllModalHtml('All Doctors', INITIAL_DOCTORS.length, DOCTOR_GRID, INITIAL_DOCTORS.map(doctorCardHtml).join(''), 'closeViewAll()') : ''}
    ${state.viewAll === 'surgeons' ? viewAllModalHtml('All Surgeons', INITIAL_SURGEONS.length, SURGEON_GRID, INITIAL_SURGEONS.map(surgeonCardHtml).join(''), 'closeViewAll()') : ''}

    <!-- UPI QR PAYMENT MODAL -->
    ${state.showQrModal ? `
      <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl p-5 sm:p-6 max-w-sm w-full max-h-[92dvh] overflow-y-auto text-center space-y-4 shadow-2xl relative">
          <button onclick="state.showQrModal=false; render();" class="absolute top-3 right-3 text-slate-400 hover:text-slate-700 font-bold">✕</button>

          <h3 class="font-bold text-slate-800 text-base">Scan & Pay via UPI</h3>
          
          <div class="p-3 bg-white border-2 border-emerald-500 rounded-xl inline-block shadow-sm">
            <canvas id="upiQrCanvas" width="220" height="220" class="mx-auto rounded-lg max-w-full h-auto"></canvas>
          </div>

          <div class="bg-blue-50 border border-blue-200 rounded-xl p-3 text-left space-y-2 text-xs">
            <div>
              <span class="text-[10px] uppercase font-bold text-blue-600 block">Paying to</span>
              <span class="font-bold text-slate-800 text-sm">${state.upi.payeeName}</span>
            </div>
            <div class="flex items-center gap-2 text-slate-700 font-semibold">
              <span>🏦</span><span>${state.upi.bankName}</span>
            </div>
            <div class="text-[11px] text-slate-600 font-semibold pt-2 border-t border-blue-100 flex justify-between">
              <span>Amount:</span>
              <span class="text-blue-700 font-bold">${inr(billTotal)}</span>
            </div>
          </div>
          <p class="text-[10px] text-slate-500">Check that the name shown in the UPI app is <strong>${state.upi.payeeName}</strong> before paying.</p>

          <div class="bg-amber-50 border border-amber-200 rounded-xl p-3 text-left space-y-2 text-[11px] text-amber-900">
            <p class="font-bold">Scan not working?</p>
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono font-semibold break-all">${state.upi.vpa}</span>
              <button type="button" onclick="copyUpiId()" class="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg shrink-0">Copy UPI ID</button>
            </div>
            <a href="${buildUpiUri(billTotal, 'Bill ' + (activePatientBill?.patientId || ''))}" class="block text-center px-2.5 py-1.5 bg-white border border-amber-300 rounded-lg font-bold text-amber-800 sm:hidden">Open in UPI app</a>
            <p class="text-amber-800">Large amounts can be declined by some UPI apps on personal accounts. Use <strong>Card (Razorpay)</strong>, which also offers UPI, or Cash instead.</p>
          </div>

          <button onclick="confirmBillingPayment('${activePatientBill?.patientId}')" class="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow">
            Confirm UPI Payment Received
          </button>
        </div>
      </div>
    ` : ''}

    <!-- CASH PAYMENT MODAL -->
    ${state.showCashModal ? `
      <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl p-5 sm:p-6 max-w-sm w-full max-h-[92dvh] overflow-y-auto space-y-4 shadow-2xl relative">
          <button onclick="closeCashModal()" class="absolute top-3 right-3 text-slate-400 hover:text-slate-700 font-bold">✕</button>
          <h3 class="font-bold text-slate-800 text-base">💵 Collect Cash Payment</h3>
          <p class="text-xs text-slate-500">Patient: <strong>${activePatientBill?.patientName}</strong></p>

          <div class="bg-slate-50 border rounded-xl p-3 flex justify-between items-center text-xs">
            <span class="text-slate-600 font-semibold">Bill total</span>
            <strong class="text-lg text-blue-700">${inr(billTotal)}</strong>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Cash received from patient (₹)</label>
            <input id="cashInput" type="number" inputmode="decimal" min="0" step="any" value="${state.cashReceived}" oninput="onCashInput(this.value)" placeholder="Enter amount" class="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-lg font-bold" />
          </div>

          <div class="flex flex-wrap gap-2 text-xs">
            <button onclick="setCashReceived(${billTotal})" class="px-3 py-1.5 rounded-lg bg-slate-100 font-semibold hover:bg-slate-200">Exact ${inr(billTotal)}</button>
            ${[500, 1000, 2000, 5000].filter(n => n > billTotal).slice(0, 3).map(n => `
              <button onclick="setCashReceived(${n})" class="px-3 py-1.5 rounded-lg bg-slate-100 font-semibold hover:bg-slate-200">${inr(n)}</button>
            `).join('')}
          </div>

          <div id="cashChangeBox" class="rounded-xl p-3 text-sm font-bold text-center bg-slate-100 text-slate-600">
            <span id="cashChange">Enter the amount received</span>
          </div>

          <button id="cashConfirmBtn" onclick="confirmCashPayment('${activePatientBill?.patientId}')" disabled class="w-full py-3 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow disabled:opacity-50 disabled:cursor-not-allowed">
            Confirm Cash Received
          </button>
        </div>
      </div>
    ` : ''}

    <!-- PAYMENT TOAST -->
    ${state.toast ? `
      <div class="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:right-6 sm:max-w-sm z-[60] px-4 py-3 rounded-xl shadow-2xl text-xs font-semibold border ${
        state.toast.type === 'success' ? 'bg-emerald-600 text-white border-emerald-400'
        : state.toast.type === 'error' ? 'bg-red-600 text-white border-red-400'
        : 'bg-slate-800 text-white border-slate-600'}">
        <div class="flex items-start gap-3">
          <span class="flex-1 break-words">${state.toast.text}</span>
          <button onclick="state.toast=null; render();" class="font-bold opacity-80 hover:opacity-100">✕</button>
        </div>
      </div>
    ` : ''}

    <!-- Footer -->
    <footer class="bg-blue-950 text-blue-200 text-xs border-t border-white/10 mt-8 sm:mt-12 py-6 px-4 text-center">
      <p>© 2026 Satya Multi-Speciality Hospital. All rights reserved.</p>
    </footer>
  `;

  lucide.createIcons();

  if (state.showCashModal) {
    updateCashUI();
    document.getElementById('cashInput')?.focus();
  }

  if (state.showQrModal) {
    const upiURI = buildUpiUri(billTotal, `Bill ${activePatientBill?.patientId || ''}`);
    renderQrCode('upiQrCanvas', upiURI);
  }
}
