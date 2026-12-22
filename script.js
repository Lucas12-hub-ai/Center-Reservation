const SUPABASE_URL = "https://ohnxhlbwzakwzhzhkhvt.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_v8DnBpF4GX4oABnGOfpRxA_QH6ruB5Q";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);


// ==========================================
// 센터
// ==========================================

const centers = {
  "서교센터": {
    capacity: 50,
    open: "06:00",
    close: "24:00"
  },

  "광흥창센터": {
    capacity: 100,
    open: "06:00",
    close: "24:00"
  },
  
  "명동센터": {
    capacity: 70,
    open: "06:00",
    close: "24:00"
  },

  "합정역센터": {
    capacity: 100,
    open: "06:00",
    close: "24:00"
  }
};


// ==========================================
// 공간
// ==========================================

const roomsByCenter = {

  "서교센터": [
    "강의실1(좌)",
    "강의실2(우)",
    "상담실1",
    "상담실2"
  ],

  "광흥창센터": [
    "강의실1",
    "강의실2",
    "상담실1",
    "상담실2"
  ],

  "명동센터": [
    "강의실",
    "상담실1",
    "상담실2"
  ],

  "합정역센터": [
    "강의실",
    "작은 상담실",
    "큰 상담실"
  ]

};


// ==========================================
// 예약 객체
// ==========================================

const reservation = {

  center: "",
  capacity: 0,
  room: "",
  rooms: [], // 공간 다중 선택 (강의실+상담실 동시 선택용)

  date: "",
  dates: [], // 여러 날짜 선택 (일회성 예약 다중 선택용)

  startTime: "",
  endTime: "",

  people: 2,

  userName: "",
  department: "",
  region: "",
  phone: "",
  purpose: "",

  reservationPassword: "",

  // 반복 예약
  isRecurring: false,
  recurringMonths: 1,
  recurringGroupId: "",
  recurringWeekdays: [] // 고정예약 반복 요일 다중선택 (예: [2,4,5] = 화목금)

};


// ==========================================
// 페이지
// ==========================================

const reservationPage =
  document.getElementById("reservationPage");

const userPage =
  document.getElementById("userPage");

const confirmPage =
  document.getElementById("confirmPage");

const completePage =
  document.getElementById("completePage");

// 20260813 1024 modified by backboneofhys
// myReservationButton -> myReservationPage

const myReservationPage =
  document.getElementById("myReservationPage");

// end

function showPage(page) {

  document
    .querySelectorAll(".page")
    .forEach(p => p.classList.remove("active"));

  page.classList.add("active");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

}


// ==========================================
// 화면 안 알림 (토스트) / 확인창
// ==========================================

// 안내 메시지: 화면 가운데 창으로 띄우고 [확인]을 눌러 닫기
function showToast(message) {

  return new Promise(resolve => {

    const overlay =
      document.createElement("div");

    overlay.className = "confirm-overlay";

    overlay.innerHTML = `
      <div class="confirm-box" role="alertdialog" aria-modal="true">
        <p class="confirm-message notice-message"></p>
        <div class="confirm-actions single">
          <button type="button" class="main-button" data-answer="ok">확인</button>
        </div>
      </div>`;

    overlay.querySelector(".confirm-message").textContent = String(message);

    const finish = () => {
      document.removeEventListener("keydown", onKey);
      overlay.remove();
      resolve();
    };

    const onKey = event => {
      if (event.key === "Escape" || event.key === "Enter") {
        event.preventDefault();
        finish();
      }
    };

    overlay.addEventListener("click", event => {
      if (event.target === overlay || event.target.dataset?.answer) finish();
    });

    document.addEventListener("keydown", onKey);
    document.body.appendChild(overlay);

    overlay.querySelector('[data-answer="ok"]').focus();

  });

}


function showConfirm(message, okText = "확인", cancelText = "취소") {

  return new Promise(resolve => {

    const overlay =
      document.createElement("div");

    overlay.className = "confirm-overlay";

    overlay.innerHTML = `
      <div class="confirm-box" role="dialog" aria-modal="true">
        <p class="confirm-message"></p>
        <div class="confirm-actions">
          <button type="button" class="sub-button" data-answer="no"></button>
          <button type="button" class="main-button" data-answer="yes"></button>
        </div>
      </div>`;

    overlay.querySelector(".confirm-message").textContent = message;
    overlay.querySelector('[data-answer="no"]').textContent = cancelText;
    overlay.querySelector('[data-answer="yes"]').textContent = okText;

    const finish = answer => {
      overlay.remove();
      resolve(answer);
    };

    overlay.addEventListener("click", event => {
      if (event.target === overlay) finish(false);
      const answer = event.target.dataset?.answer;
      if (answer) finish(answer === "yes");
    });

    document.body.appendChild(overlay);

    overlay.querySelector('[data-answer="yes"]').focus();

  });

}


// ==========================================
// 입력값 확인 (연락처 / 비밀번호)
// ==========================================

function isValidPhone(phone) {

  return /^01[016789]\d{7,8}$/.test(
    String(phone).replace(/\D/g, "")
  );

}


function isValidPassword(password) {

  return /^\d{4}$/.test(String(password));

}


function formatPhone(value) {

  const digits =
    String(value).replace(/\D/g, "").slice(0, 11);

  if (digits.length < 4) return digits;

  if (digits.length < 8) {
    return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  }

  if (digits.length === 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;

}


// 연락처는 입력하면서 하이픈 자동 입력, 비밀번호는 숫자만
document.addEventListener("input", event => {

  const el = event.target;

  if (el.matches('input[type="tel"]')) {
    el.value = formatPhone(el.value);
  }

  if (el.matches("#reservationPassword")) {
    el.value = el.value.replace(/\D/g, "").slice(0, 4);
  }

  // 입력을 고치면 그 칸의 오류 문구 지우기
  clearFieldError(el.id);

});


function setFieldError(id, message) {

  const input =
    document.getElementById(id);

  if (!input) return;

  clearFieldError(id);

  input.classList.add("has-error");

  const error =
    document.createElement("p");

  error.className = "field-error";
  error.dataset.for = id;
  error.textContent = message;

  input.insertAdjacentElement("afterend", error);

}


function clearFieldError(id) {

  if (!id) return;

  document.getElementById(id)?.classList.remove("has-error");

  document
    .querySelectorAll(`.field-error[data-for="${id}"]`)
    .forEach(el => el.remove());

}


// ==========================================
// 지난 시간 판단 (오늘 날짜의 이미 지난 시간은 예약 불가)
// ==========================================

function todayString() {

  return dateToString(new Date());

}


function nowMinutes() {

  const now = new Date();

  return now.getHours() * 60 + now.getMinutes();

}


function isPastSlot(dateString, time) {

  return (
    dateString === todayString() &&
    timeToMinutes(time) < nowMinutes()
  );

}


// ==========================================
// 시간 함수
// ==========================================

function timeToMinutes(time) {

  const [hour, minute] =
    time.split(":").map(Number);

  return hour * 60 + minute;

}


function minutesToTime(minutes) {

  let hour =
    Math.floor(minutes / 60);

  const minute =
    minutes % 60;

  if (hour >= 24) {
    hour = 24;
  }

  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;

}


function addMinutes(time, amount) {

  return minutesToTime(
    timeToMinutes(time) + amount
  );

}


function createTimeList() {

  const times = [];

  for (let hour = 0; hour < 24; hour++) {

    for (let minute = 0; minute < 60; minute += 30) {

      times.push(
        `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
      );

    }

  }

  return times;

}


const allTimes = createTimeList();


// ==========================================
// 페이지 요소
// ==========================================

const centerOptions =
  document.querySelectorAll(".center-option");

const roomSection =
  document.getElementById("roomSection");

const roomGrid =
  document.getElementById("roomGrid");

const calendarDays =
  document.getElementById("calendarDays");

const monthTitle =
  document.getElementById("monthTitle");

const timeSlotNotice =
  document.getElementById("timeSlotNotice");

const timeSlotWrapperOuter =
  document.getElementById("timeSlotWrapperOuter");

const timeSlotWrapper =
  document.getElementById("timeSlotWrapper");

const timeSlotGrid =
  document.getElementById("timeSlotGrid");


// ==========================================
// 예약 데이터
// ==========================================

let bookedReservations = [];

let myReservations = []; // 내 예약 조회용

let myReservationAuth = null; // 내 예약 조회 시 입력한 이름·연락처·비밀번호

// ==========================================
// 센터 선택
// ==========================================

centerOptions.forEach(option => {

  option.addEventListener("click", async () => {

    centerOptions.forEach(item =>
      item.classList.remove("selected")
    );

    option.classList.add("selected");

    reservation.center =
      option.dataset.center;

    reservation.capacity =
      Number(option.dataset.capacity);

    reservation.room = "";
    reservation.rooms = [];

    reservation.startTime = "";
    reservation.endTime = "";

    document.getElementById(
      "capacityText"
    ).textContent =
      `${reservation.center}은 최대 ${reservation.capacity}명까지 이용할 수 있습니다.`;

    document.getElementById(
      "quickCenter"
    ).textContent =
      reservation.center;

    document.getElementById(
      "quickRoom"
    ).textContent =
      "선택하기";

    renderRooms();

    renderWeeklyReservation();

    renderCalendar();

    renderTimeSlots();

    updateDuration();

    updateQuickTime();

    validateReservation();

  });

});


// ==========================================
// 공간
// ==========================================

function renderRooms() {

  roomGrid.innerHTML = "";

  const rooms =
    roomsByCenter[reservation.center] || [];

  if (!rooms.length) {

    roomSection.style.display = "none";

    return;

  }

  roomSection.style.display = "block";


  rooms.forEach(room => {

    const button =
      document.createElement("button");

    button.type = "button";

    button.className =
      "room-option";

    const isLecture =
      room.startsWith("강의실");

    const iconSvg = isLecture
      ? `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
           <rect x="3" y="4" width="18" height="12" rx="1.5" stroke="currentColor" stroke-width="1.6"/>
           <path d="M8 20h8M12 16v4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
           <path d="M7 9l3 2-3 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
         </svg>`
      : `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
           <circle cx="9" cy="8" r="3" stroke="currentColor" stroke-width="1.6"/>
           <path d="M3.5 20c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
           <circle cx="17" cy="9" r="2.4" stroke="currentColor" stroke-width="1.6"/>
           <path d="M15 20c0-2.4 1.8-4.3 4.3-4.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
         </svg>`;

    button.innerHTML =
      `<span class="option-icon small">${iconSvg}</span><span class="room-option-label">${room}</span>`;


    if (reservation.rooms.includes(room)) {

      button.classList.add("selected");

    }


    button.addEventListener(
      "click",
      async () => {

        // 공간은 하나만 선택 (다른 공간을 누르면 교체)
        if (reservation.room === room) return;

        reservation.rooms = [room];

        reservation.room = room;

        reservation.startTime = "";
        reservation.endTime = "";

        document.getElementById(
          "quickRoom"
        ).textContent =
          room;

        renderRooms();

        await loadBookedReservations();

        await renderWeeklyReservation();

        renderCalendar();

        updateDuration();

        updateQuickTime();

        validateReservation();

      }
    );


    roomGrid.appendChild(button);

  });

}


// ==========================================
// 달력
// ==========================================

let currentDate = new Date();

const today = new Date();


function dateToString(date) {

  const year =
    date.getFullYear();

  const month =
    String(date.getMonth() + 1).padStart(2, "0");

  const day =
    String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;

}


function renderCalendar() {

  calendarDays.innerHTML = "";

  const year =
    currentDate.getFullYear();

  const month =
    currentDate.getMonth();

  monthTitle.textContent =
    `${year}.${String(month + 1).padStart(2, "0")}`;


  const firstDay =
    new Date(year, month, 1).getDay();

  const lastDate =
    new Date(year, month + 1, 0).getDate();


  for (let i = 0; i < firstDay; i++) {

    const empty =
      document.createElement("div");

    calendarDays.appendChild(empty);

  }


  for (let day = 1; day <= lastDate; day++) {

    const button =
      document.createElement("button");

    button.textContent = day;


    const dateObject =
      new Date(year, month, day);

    const todayOnly =
      new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
      );


    const dateString =
      dateToString(dateObject);


    if (dateObject < todayOnly) {

      button.classList.add("disabled");

      calendarDays.appendChild(button);

      continue;

    }


    if (
      year === today.getFullYear() &&
      month === today.getMonth() &&
      day === today.getDate()
    ) {

      button.classList.add("today");

    }


    if (
      reservation.dates.includes(dateString)
    ) {

      button.classList.add("selected");

    }


    // 예약 여부 점 표시
    if (
      calendarReservationDates.has(dateString)
    ) {

      button.classList.add(
        "has-reservation"
      );

    }


    button.addEventListener(
      "click",
      async () => {

        if (reservation.isRecurring) {

          // 고정 사용: 시작 날짜 하나만 선택 (클릭할 때마다 교체)
          reservation.dates = [dateString];

        } else {

          // 일회성: 여러 날짜를 토글 방식으로 선택
          const index =
            reservation.dates.indexOf(dateString);

          if (index === -1) {

            reservation.dates.push(dateString);

            reservation.dates.sort();

          } else {

            reservation.dates.splice(index, 1);

          }

        }

        reservation.date =
          reservation.dates[0] || "";

        reservation.startTime = "";
        reservation.endTime = "";

        updateSelectedDatesUI();

        renderCalendar();

        await loadBookedReservations();

        updateDuration();

        updateQuickTime();

        validateReservation();

      }
    );


    calendarDays.appendChild(button);

  }

}


// ==========================================
// 선택된 날짜 표시 (칩)
// ==========================================

function updateSelectedDatesUI() {

  const wrap =
    document.getElementById("selectedDatesChips");

  if (!wrap) return;

  wrap.innerHTML = "";

  if (reservation.dates.length === 0) {

    wrap.innerHTML =
      `<span class="chips-empty">선택된 날짜가 없습니다.</span>`;

  } else {

    reservation.dates.forEach(dateString => {

      const chip =
        document.createElement("span");

      chip.className = "selected-date-chip";

      const [y, m, d] =
        dateString.split("-");

      chip.innerHTML =
        `${Number(m)}.${Number(d)}` +
        (reservation.isRecurring
          ? ""
          : `<span data-date="${dateString}">×</span>`);

      wrap.appendChild(chip);

    });

  }


  // 빠른 요약(quickDate) 갱신
  const quickDate =
    document.getElementById("quickDate");

  if (reservation.dates.length === 0) {

    quickDate.textContent = "선택하기";

  } else if (reservation.dates.length === 1) {

    const [y, m, d] =
      reservation.dates[0].split("-");

    quickDate.textContent =
      `${Number(y)}년 ${Number(m)}월 ${Number(d)}일`;

  } else {

    const [y, m, d] =
      reservation.dates[0].split("-");

    quickDate.textContent =
      `${Number(m)}월 ${Number(d)}일 외 ${reservation.dates.length - 1}일`;

  }


  // 칩의 × 클릭하면 그 날짜만 선택 해제
  wrap.querySelectorAll("[data-date]").forEach(el => {

    el.addEventListener("click", async () => {

      const target = el.dataset.date;

      reservation.dates =
        reservation.dates.filter(d => d !== target);

      reservation.date =
        reservation.dates[0] || "";

      reservation.startTime = "";
      reservation.endTime = "";

      updateSelectedDatesUI();

      renderCalendar();

      await loadBookedReservations();

      updateDuration();

      updateQuickTime();

      validateReservation();

    });

  });

}


document.getElementById(
  "prevMonth"
).addEventListener(
  "click",
  async () => {

    currentDate.setMonth(
      currentDate.getMonth() - 1
    );

    await loadCalendarReservationDates();

    renderCalendar();

  }
);


document.getElementById(
  "nextMonth"
).addEventListener(
  "click",
  async () => {

    currentDate.setMonth(
      currentDate.getMonth() + 1
    );

    await loadCalendarReservationDates();

    renderCalendar();

  }
);


// ==========================================
// 월간 예약 날짜
// ==========================================

let calendarReservationDates =
  new Set();


async function loadCalendarReservationDates() {

  calendarReservationDates =
    new Set();


  if (
    !reservation.center ||
    !reservation.room
  ) {

    renderCalendar();

    return;

  }


  const year =
    currentDate.getFullYear();

  const month =
    currentDate.getMonth();


  const startDate =
    `${year}-${String(month + 1).padStart(2, "0")}-01`;


  const lastDay =
    new Date(
      year,
      month + 1,
      0
    ).getDate();


  const endDate =
    `${year}-${String(month + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;


  const { data, error } =
    await supabaseClient
      .from("Reservations")
      .select("date")
      .eq("center", reservation.center)
      .eq("room", reservation.room)
      .gte("date", startDate)
      .lte("date", endDate);


  if (error) {

    console.error(
      "달력 예약 조회 오류:",
      error
    );

    return;

  }


  (data || []).forEach(item => {

    calendarReservationDates.add(
      item.date
    );

  });

}


// ==========================================
// 시간 슬롯
// ==========================================

function generateSlots(open, close) {

  const start =
    timeToMinutes(open);

  const end =
    timeToMinutes(close);

  const slots = [];

  for (
    let minute = start;
    minute < end;
    minute += 30
  ) {

    slots.push(
      minutesToTime(minute)
    );

  }

  return slots;

}


function isBooked(time) {

  const slotStart =
    timeToMinutes(time);

  const slotEnd =
    slotStart + 30;


  return bookedReservations.some(item => {

    const bookedStart =
      timeToMinutes(item.start_time);

    const bookedEnd =
      timeToMinutes(item.end_time);

    return (
      slotStart < bookedEnd &&
      slotEnd > bookedStart
    );

  });

}


async function loadBookedReservations() {

  if (
    !reservation.center ||
    reservation.dates.length === 0 ||
    reservation.rooms.length === 0
  ) {

    bookedReservations = [];

    renderTimeSlots();

    return;

  }


  const { data, error } =
    await supabaseClient
      .from("Reservations")
      .select(`
        start_time,
        end_time
      `)
      .eq(
        "center",
        reservation.center
      )
      .in(
        "date",
        reservation.dates
      )
      .in(
        "room",
        reservation.rooms
      );


  if (error) {

    console.error(
      "예약 시간 조회 오류:",
      error
    );

    bookedReservations = [];

    renderTimeSlots();

    return;

  }


  bookedReservations =
    data || [];

  renderTimeSlots();

}


// ==========================================
// 시간 슬롯 표시
// ==========================================

function renderTimeSlots() {

  timeSlotGrid.innerHTML = "";

  timeSlotList.innerHTML = "";


  // 센터 → 이용공간 → 이용날짜 순서로 선택해야 시간 선택 가능
  const prerequisiteNotice =
    !reservation.center
      ? "센터를 먼저 선택해주세요."
      : reservation.rooms.length === 0
        ? "이용공간을 먼저 선택해주세요."
        : reservation.dates.length === 0
          ? "이용날짜를 먼저 선택해주세요."
          : "";


  if (prerequisiteNotice) {

    timeSlotNotice.textContent =
      prerequisiteNotice;

    timeSlotNotice.style.display =
      "block";

    timeSlotWrapperOuter.style.display =
      "none";

    timeSlotListGuide.textContent = "";

    return;

  }


  timeSlotNotice.style.display =
    "none";

  timeSlotWrapperOuter.style.display =
    "flex";


  const center =
    centers[reservation.center];

  const slots =
    generateSlots(
      center.open,
      center.close
    );


  const startMinutes =
    reservation.startTime
      ? timeToMinutes(reservation.startTime)
      : null;

  const endMinutes =
    reservation.endTime
      ? timeToMinutes(reservation.endTime)
      : null;


  slots.forEach(time => {

    const minutes =
      timeToMinutes(time);

    const booked =
      isBooked(time);

    // 오늘 날짜가 포함돼 있으면 이미 지난 시간은 선택 불가
    const past =
      reservation.dates.some(date => isPastSlot(date, time));

    const button =
      document.createElement("button");

    button.type = "button";

    button.className =
      "time-slot";

    button.title =
      past ? `${time} (지난 시간)` : time;


    if (minutes % 60 === 0) {

      button.innerHTML =
        `<span class="slot-label">${String(Math.floor(minutes / 60)).padStart(2, "0")}</span>`;

    }


    if (booked || past) {

      button.classList.add(
        booked ? "booked" : "past"
      );

      button.disabled = true;

      timeSlotGrid.appendChild(
        button
      );

      return;

    }


    if (
      startMinutes !== null &&
      endMinutes !== null &&
      minutes >= startMinutes &&
      minutes < endMinutes
    ) {

      button.classList.add(
        "selected"
      );

    }


    else if (
      startMinutes !== null &&
      endMinutes === null &&
      minutes === startMinutes
    ) {

      button.classList.add(
        "selected",
        "start-only"
      );

    }


    button.addEventListener(
      "click",
      () => handleSlotClick(time)
    );


    timeSlotGrid.appendChild(
      button
    );

  });


  renderTimeList(slots);

}


// ==========================================
// 휴대폰용 시간 선택 (큰 버튼 목록)
// 시작 시간 → 끝나는 시간 순서로 정확한 시각을 고름
// ==========================================

const timeSlotList =
  document.getElementById("timeSlotList");

const timeSlotListGuide =
  document.getElementById("timeSlotListGuide");


function isUnavailableStart(time) {

  return (
    isBooked(time) ||
    reservation.dates.some(date => isPastSlot(date, time))
  );

}


function renderTimeList(slots) {

  const center =
    centers[reservation.center];

  const choosingEnd =
    reservation.startTime && !reservation.endTime;

  const start =
    reservation.startTime ? timeToMinutes(reservation.startTime) : null;

  const end =
    reservation.endTime ? timeToMinutes(reservation.endTime) : null;


  timeSlotListGuide.textContent =
    !reservation.startTime
      ? "① 시작 시간을 골라주세요."
      : choosingEnd
        ? `② ${reservation.startTime}부터, 끝나는 시간을 골라주세요.`
        : `${reservation.startTime} ~ ${reservation.endTime} 선택됨 · 다른 시간을 누르면 새로 고를 수 있어요.`;


  // 끝나는 시간은 다음 예약 시작 전까지만 가능
  let endLimit =
    timeToMinutes(center.close);

  if (choosingEnd) {

    bookedReservations.forEach(item => {

      const bookedStart =
        timeToMinutes(item.start_time);

      if (bookedStart >= start + 30 && bookedStart < endLimit) {
        endLimit = bookedStart;
      }

    });

  }


  // 시작 후보: 운영 시작 ~ 마감 30분 전 / 끝 후보: 여기에 마감 시각 추가
  [...slots, center.close].forEach(time => {

    const minutes =
      timeToMinutes(time);

    const button =
      document.createElement("button");

    button.type = "button";
    button.className = "time-chip";
    button.textContent = time;


    let disabled;

    if (choosingEnd) {

      disabled =
        minutes <= start || minutes > endLimit;

    } else {

      disabled =
        time === center.close || isUnavailableStart(time);

      if (isBooked(time)) button.classList.add("booked");

    }

    if (
      (start !== null && minutes === start) ||
      (end !== null && minutes === end)
    ) {
      button.classList.add("edge");
    } else if (start !== null && end !== null && minutes > start && minutes < end) {
      button.classList.add("in-range");
    }

    button.disabled = disabled;

    button.addEventListener(
      "click",
      () => handleTimeListClick(time)
    );

    timeSlotList.appendChild(button);

  });

}


function handleTimeListClick(time) {

  const choosingEnd =
    reservation.startTime && !reservation.endTime;

  if (
    choosingEnd &&
    timeToMinutes(time) > timeToMinutes(reservation.startTime)
  ) {

    if (hasBookedBetween(reservation.startTime, time)) {

      showToast("선택한 구간 중간에 이미 예약이 있어요.");

      return;

    }

    reservation.endTime = time;

  } else {

    // 시작 시간을 새로 고름 (끝나는 시간은 다시 선택)
    if (isUnavailableStart(time)) return;

    reservation.startTime = time;
    reservation.endTime = "";

  }

  renderTimeSlots();

  updateDuration();

  updateQuickTime();

  validateReservation();

}


// ==========================================
// 시간 선택
// ==========================================

function handleSlotClick(time) {

  const clicked =
    timeToMinutes(time);


  if (
    !reservation.startTime ||
    reservation.endTime
  ) {

    reservation.startTime =
      time;

    reservation.endTime =
      "";

  }

  else {

    const start =
      timeToMinutes(
        reservation.startTime
      );


    if (clicked <= start) {

      reservation.startTime =
        time;

      reservation.endTime =
        "";

    }

    else {

      const end =
        addMinutes(time, 30);


      if (
        hasBookedBetween(
          reservation.startTime,
          end
        )
      ) {

        showToast(
          "선택한 구간 중간에 이미 예약이 있어요."
        );

        return;

      }


      reservation.endTime =
        end;

    }

  }


  renderTimeSlots();

  updateDuration();

  updateQuickTime();

  validateReservation();

}


// ==========================================
// 예약 중간 충돌
// ==========================================

function hasBookedBetween(
  startTime,
  endTime
) {

  const start =
    timeToMinutes(startTime);

  const end =
    timeToMinutes(endTime);


  return bookedReservations.some(item => {

    const bookedStart =
      timeToMinutes(
        item.start_time
      );

    const bookedEnd =
      timeToMinutes(
        item.end_time
      );


    return (
      start < bookedEnd &&
      end > bookedStart
    );

  });

}


// ==========================================
// 빠른 시간 선택
// ==========================================

document
  .querySelectorAll(".quick-time-button")
  .forEach(button => {

    button.addEventListener(
      "click",
      () => {

        if (!reservation.startTime) {

          showToast(
            "먼저 시작시간을 선택해주세요."
          );

          return;

        }


        const duration =
          button.dataset.duration;


        let endTime;


        if (duration === "all") {

          endTime =
            centers[
              reservation.center
            ].close;

        }

        else {

          // 이미 종료시간이 있으면 거기서부터 누적해서 더함
          // (예: +1시간을 세 번 누르면 총 +3시간)
          const base =
            reservation.endTime ||
            reservation.startTime;

          endTime =
            addMinutes(
              base,
              Number(duration)
            );

        }


        const close =
          timeToMinutes(
            centers[
              reservation.center
            ].close
          );


        if (
          timeToMinutes(endTime) > close
        ) {

          showToast(
            "센터 운영시간을 초과합니다."
          );

          return;

        }


        if (
          hasBookedBetween(
            reservation.startTime,
            endTime
          )
        ) {

          showToast(
            "선택한 시간 안에 이미 예약된 시간이 있습니다."
          );

          return;

        }


        reservation.endTime =
          endTime;


        renderTimeSlots();

        updateDuration();

        updateQuickTime();

        validateReservation();

      }
    );

  });


// ==========================================
// 총 이용시간
// ==========================================

function updateDuration() {

  const strong =
    document
      .getElementById("durationDisplay")
      .querySelector("strong");


  if (
    !reservation.startTime ||
    !reservation.endTime
  ) {

    strong.textContent =
      "선택해주세요";

    return;

  }


  const difference =
    timeToMinutes(
      reservation.endTime
    ) -
    timeToMinutes(
      reservation.startTime
    );


  if (difference <= 0) {

    strong.textContent =
      "선택해주세요";

    return;

  }


  const hours =
    Math.floor(
      difference / 60
    );

  const minutes =
    difference % 60;


  let result = "";


  if (hours) {

    result +=
      `${hours}시간`;

  }


  if (minutes) {

    if (result) {
      result += " ";
    }

    result +=
      `${minutes}분`;

  }


  strong.textContent =
    result;

}


// ==========================================
// 빠른 시간 표시
// ==========================================

function updateQuickTime() {

  const element =
    document.getElementById(
      "quickTime"
    );


  if (
    reservation.startTime &&
    reservation.endTime
  ) {

    element.textContent =
      `${reservation.startTime} ~ ${reservation.endTime}`;

    return;

  }


  if (reservation.startTime) {

    element.textContent =
      `${reservation.startTime} ~`;

    return;

  }


  element.textContent =
    "선택하기";

}


// ==========================================
// 주간 예약 현황
// ==========================================

let weekOffset = 0;

let weeklySelectedIndex = null; // 휴대폰 주간현황에서 고른 요일 (null이면 오늘로)


function getStartOfWeek(date) {

  const result =
    new Date(date);

  const day =
    result.getDay();

  result.setDate(
    result.getDate() - day
  );

  result.setHours(
    0, 0, 0, 0
  );

  return result;

}


function getWeekDates() {

  const base =
    new Date();

  base.setDate(
    base.getDate() +
    weekOffset * 7
  );


  const start =
    getStartOfWeek(base);

  const dates = [];


  for (let i = 0; i < 7; i++) {

    const date =
      new Date(start);

    date.setDate(
      start.getDate() + i
    );

    dates.push(date);

  }


  return dates;

}


async function renderWeeklyReservation() {

  const section =
    document.getElementById(
      "weeklyReservationSection"
    );


  if (
    !reservation.center ||
    !reservation.room
  ) {

    section.style.display =
      "none";

    return;

  }


  section.style.display =
    "block";


  const dates =
    getWeekDates();


  const startDate =
    dateToString(dates[0]);

  const endDate =
    dateToString(dates[6]);


  document.getElementById(
    "weeklyDateRange"
  ).textContent =
    `${dates[0].getFullYear()}년 ${dates[0].getMonth() + 1}월 ${dates[0].getDate()}일 ~ ${dates[6].getMonth() + 1}월 ${dates[6].getDate()}일`;


  // 가운데 월 표시 (주가 두 달에 걸치면 "10월 · 11월")
  const firstMonth =
    dates[0].getMonth() + 1;

  const lastMonth =
    dates[6].getMonth() + 1;

  document.getElementById(
    "weeklyMonth"
  ).textContent =
    firstMonth === lastMonth
      ? `${firstMonth}월`
      : `${firstMonth}월 · ${lastMonth}월`;


  const { data, error } =
    await supabaseClient
      .from("Reservations")
      .select(`
        date,
        start_time,
        end_time,
        user_name,
        department,
        purpose
      `)
      .eq(
        "center",
        reservation.center
      )
      .eq(
        "room",
        reservation.room
      )
      .gte(
        "date",
        startDate
      )
      .lte(
        "date",
        endDate
      )
      .order(
        "start_time",
        { ascending: true }
      );


  if (error) {

    console.error(
      "주간 예약 조회 오류:",
      error
    );

    return;

  }


  const reservations =
    data || [];


  const calendar =
    document.getElementById(
      "weeklyCalendar"
    );


  calendar.innerHTML = "";


  const dayNames =
    [
      "일",
      "월",
      "화",
      "수",
      "목",
      "금",
      "토"
    ];


  const todayString =
    dateToString(
      new Date()
    );


  // 휴대폰: 요일 탭에서 고른 날짜 하나만 보여줌 (기본은 오늘, 없으면 첫날)
  if (weeklySelectedIndex === null) {

    const todayIndex =
      dates.findIndex(date => dateToString(date) === todayString);

    weeklySelectedIndex =
      todayIndex === -1 ? 0 : todayIndex;

  }

  const tabs =
    document.getElementById("weeklyTabs");

  tabs.innerHTML = "";

  dates.forEach((date, index) => {

    const dateString =
      dateToString(date);

    const tab =
      document.createElement("button");

    tab.type = "button";

    tab.className =
      "week-tab" +
      (index === 0 ? " sun" : "") +
      (index === 6 ? " sat" : "") +
      (dateString === todayString ? " today" : "") +
      (index === weeklySelectedIndex ? " active" : "");

    const count =
      reservations.filter(item => item.date === dateString).length;

    tab.innerHTML = `
      <span class="day-name">${dayNames[index]}</span>
      <span class="day-number">${date.getDate()}</span>
      <span class="week-tab-count">${count ? `${count}건` : ""}</span>
    `;

    tab.addEventListener("click", () => {

      weeklySelectedIndex = index;

      tabs.querySelectorAll(".week-tab").forEach((el, i) =>
        el.classList.toggle("active", i === index)
      );

      calendar.querySelectorAll(".week-day").forEach((el, i) =>
        el.classList.toggle("active", i === index)
      );

    });

    tabs.appendChild(tab);

  });


  dates.forEach(
    (date, index) => {

      const dateString =
        dateToString(date);


      const dayColumn =
        document.createElement(
          "div"
        );

      dayColumn.className =
        "week-day" +
        (index === weeklySelectedIndex ? " active" : "");


      const header =
        document.createElement(
          "div"
        );

      header.className =
        "week-day-header";


      if (index === 0) {
        header.classList.add("sun");
      }

      if (index === 6) {
        header.classList.add("sat");
      }

      if (dateString === todayString) {
        header.classList.add("today");
      }


      header.innerHTML = `
        <span class="day-name">${dayNames[index]}</span>
        <span class="day-number">${date.getDate()}</span>
      `;


      const body =
        document.createElement(
          "div"
        );

      body.className =
        "week-day-body";


      const dayReservations =
        reservations.filter(
          item =>
            item.date === dateString
        );


      if (!dayReservations.length) {

        body.innerHTML =
          `<div class="week-empty">예약 없음</div>`;

      }


      dayReservations.forEach(
        item => {

          const card =
            document.createElement(
              "div"
            );

          card.className =
            "week-reservation";


          card.innerHTML = `
            <div class="week-reservation-time">
              ${item.start_time} ~ ${item.end_time}
            </div>

            <div class="week-reservation-name">
              ${escapeHTML(item.user_name || "")}
            </div>

            <div class="week-reservation-department">
              ${escapeHTML(item.department || "")}
            </div>

            <div class="week-reservation-purpose">
              ${escapeHTML(item.purpose || "")}
            </div>
          `;


          body.appendChild(card);

        }
      );


      dayColumn.appendChild(header);

      dayColumn.appendChild(body);

      calendar.appendChild(dayColumn);

    }
  );

}


// ==========================================
// 주간 이동
// ==========================================

document.getElementById(
  "prevWeek"
).addEventListener(
  "click",
  async () => {

    weekOffset--;

    weeklySelectedIndex = null;

    await renderWeeklyReservation();

  }
);


document.getElementById(
  "nextWeek"
).addEventListener(
  "click",
  async () => {

    weekOffset++;

    weeklySelectedIndex = null;

    await renderWeeklyReservation();

  }
);


document.getElementById(
  "thisWeekButton"
).addEventListener(
  "click",
  async () => {

    weekOffset = 0;

    weeklySelectedIndex = null;

    await renderWeeklyReservation();

  }
);


// ==========================================
// HTML escape
// ==========================================

function escapeHTML(value) {

  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

}


// ==========================================
// 반복 예약
// ==========================================

document
  .querySelectorAll(
    'input[name="reservationType"]'
  )
  .forEach(radio => {

    radio.addEventListener(
      "change",
      () => {

        const recurring =
          document.querySelector(
            'input[name="reservationType"]:checked'
          ).value === "recurring";


        reservation.isRecurring =
          recurring;

        // 고정 사용으로 바꾸면 시작 날짜 1개만 남기고 정리
        if (recurring && reservation.dates.length > 1) {

          reservation.dates =
            [reservation.dates[0]];

          reservation.date =
            reservation.dates[0];

          renderCalendar();
          updateSelectedDatesUI();

        }


        document.getElementById(
          "recurringOptions"
        ).style.display =
          recurring
            ? "block"
            : "none";

        updateRecurringPreview();

      }
    );

  });


// ==========================================
// 고정예약 - 반복 요일 다중선택
// ==========================================

document
  .querySelectorAll(
    '#weekdayCheckboxes input[type="checkbox"]'
  )
  .forEach(checkbox => {

    checkbox.addEventListener(
      "change",
      () => {

        reservation.recurringWeekdays =
          Array.from(
            document.querySelectorAll(
              '#weekdayCheckboxes input[type="checkbox"]:checked'
            )
          ).map(el => Number(el.value));

        updateRecurringPreview();

      }
    );

  });


document.getElementById(
  "recurringMonths"
).addEventListener(
  "change",
  event => {

    const customInput =
      document.getElementById(
        "recurringMonthsCustom"
      );

    if (event.target.value === "custom") {

      customInput.style.display = "block";

      reservation.recurringMonths =
        Number(customInput.value) || 1;

    } else {

      customInput.style.display = "none";

      reservation.recurringMonths =
        Number(event.target.value);

    }

    updateRecurringPreview();

  }
);


document.getElementById(
  "recurringMonthsCustom"
).addEventListener(
  "input",
  event => {

    const value =
      Math.max(1, Math.min(24, Number(event.target.value) || 1));

    reservation.recurringMonths = value;

    updateRecurringPreview();

  }
);


// ==========================================
// 인원
// ==========================================

const peopleCount =
  document.getElementById(
    "peopleCount"
  );


function updatePeople() {

  peopleCount.value =
    reservation.people;

  document.getElementById(
    "quickPeople"
  ).textContent =
    `${reservation.people}명`;

}


document.getElementById(
  "minusPeople"
).addEventListener(
  "click",
  () => {

    if (
      reservation.people > 1
    ) {

      reservation.people--;

      updatePeople();

    }

  }
);


document.getElementById(
  "plusPeople"
).addEventListener(
  "click",
  () => {

    if (
      reservation.capacity &&
      reservation.people <
      reservation.capacity
    ) {

      reservation.people++;

      updatePeople();

    }

  }
);


peopleCount.addEventListener(
  "change",
  () => {

    let value =
      parseInt(
        peopleCount.value,
        10
      );


    if (
      isNaN(value) ||
      value < 1
    ) {

      value = 1;

    }


    if (
      reservation.capacity &&
      value >
      reservation.capacity
    ) {

      value =
        reservation.capacity;

      showToast(
        `${reservation.center}은 최대 ${reservation.capacity}명까지 이용할 수 있습니다.`
      );

    }


    reservation.people =
      value;

    updatePeople();

  }
);


// ==========================================
// 예약 가능 여부
// ==========================================

function validateReservation() {

  const nextButton =
    document.getElementById(
      "nextButton"
    );


  const complete =
    reservation.center &&
    reservation.rooms.length > 0 &&
    reservation.dates.length > 0 &&
    reservation.startTime &&
    reservation.endTime &&
    reservation.people > 0;


  nextButton.disabled =
    !complete;

  updateStepLocks();

  updateQuickLine();

  updateRecurringPreview();

}


// ==========================================
// 휴대폰 하단 고정 바의 한 줄 요약
// ==========================================

function updateQuickLine() {

  const line =
    document.getElementById("quickLine");

  if (!line) return;

  const parts =
    ["quickCenter", "quickRoom", "quickDate", "quickTime", "quickPeople"]
      .map(id => document.getElementById(id).textContent.trim())
      .filter(text => text && text !== "선택하기");

  line.textContent =
    reservation.center
      ? parts.join(" · ")
      : "센터를 선택해주세요";

}


// ==========================================
// 단계별 선택 잠금 (센터 → 공간 → 날짜 → 시간)
// ==========================================

function updateStepLocks() {

  const dateLocked =
    !reservation.center ||
    reservation.rooms.length === 0;

  const timeLocked =
    dateLocked ||
    reservation.dates.length === 0;


  document
    .getElementById("dateCard")
    .classList.toggle("step-locked", dateLocked);

  document
    .getElementById("timeCard")
    .classList.toggle("step-locked", timeLocked);


  document.getElementById(
    "dateStepNotice"
  ).textContent =
    !reservation.center
      ? "센터를 먼저 선택해주세요."
      : "이용공간을 먼저 선택해주세요.";

}


// ==========================================
// 다음
// ==========================================

document.getElementById(
  "nextButton"
).addEventListener(
  "click",
  () => {

    showPage(userPage);

  }
);


// ==========================================
// 예약자 정보
// ==========================================

document.getElementById(
  "checkReservation"
).addEventListener(
  "click",
  () => {

    const name =
      document.getElementById(
        "userName"
      ).value.trim();

    const department =
      document.getElementById(
        "department"
      ).value.trim();
    
      const region =
      document.getElementById(
        "region"
      ).value.trim();

    const phone =
      document.getElementById(
        "phone")
        .value
        .replace(/-/g, "")
        .trim();

    const purpose =
      document.getElementById(
        "purpose"
      ).value.trim();

    const reservationPassword =
      document.getElementById(
        "reservationPassword"
      ).value.trim();


    // 잘못된 칸마다 바로 아래에 이유를 표시
    const errors = [];

    if (!name) errors.push(["userName", "예약자 이름을 입력해주세요."]);

    if (!department) errors.push(["department", "부서를 입력해주세요."]);

    if (!region) errors.push(["region", "센터(지역)를 입력해주세요."]);

    if (!phone) {
      errors.push(["phone", "연락처를 입력해주세요."]);
    } else if (!isValidPhone(phone)) {
      errors.push(["phone", "010-1234-5678 형식의 휴대폰 번호를 입력해주세요."]);
    }

    if (!purpose) errors.push(["purpose", "사용 목적을 입력해주세요."]);

    if (!reservationPassword) {
      errors.push(["reservationPassword", "예약 비밀번호를 입력해주세요."]);
    } else if (!isValidPassword(reservationPassword)) {
      errors.push(["reservationPassword", "예약 비밀번호는 숫자 4자리로 입력해주세요."]);
    }


    ["userName", "department", "region", "phone", "purpose", "reservationPassword"]
      .forEach(clearFieldError);

    if (errors.length) {

      errors.forEach(([id, message]) => setFieldError(id, message));

      document.getElementById(errors[0][0]).focus();

      return;

    }

    reservation.userName =
      name;

    reservation.department =
      department;

    reservation.region =
      region;

    reservation.phone =
      phone;

    reservation.purpose =
      purpose;

    reservation.reservationPassword =
      reservationPassword;
      
    updateConfirmation();

    showPage(confirmPage);

  }
);


// ==========================================
// 확인 페이지
// ==========================================

function updateConfirmation() {

  document.getElementById(
    "confirmCenter"
  ).textContent =
    reservation.center;


  document.getElementById(
    "confirmRoom"
  ).textContent =
    reservation.rooms.join(" + ");


  document.getElementById(
    "confirmDate"
  ).textContent =
    reservation.isRecurring || reservation.dates.length <= 1
      ? formatDate(reservation.date)
      : `${formatDate(reservation.dates[0])} 외 ${reservation.dates.length - 1}일`;


  document.getElementById(
    "confirmTime"
  ).textContent =
    `${reservation.startTime} ~ ${reservation.endTime}`;


  document.getElementById(
    "confirmPeople"
  ).textContent =
    `${reservation.people}명`;


  document.getElementById(
    "confirmReservationType"
  ).textContent =
    reservation.isRecurring
      ? `고정 사용 · ${reservation.recurringMonths}개월`
      : "일회성 사용";


  document.getElementById(
    "confirmName"
  ).textContent =
    reservation.userName;


  document.getElementById(
    "confirmDepartment"
  ).textContent =
    reservation.department;

  document.getElementById(
    "confirmRegion"
  ).textContent =
    reservation.region;

  document.getElementById(
    "confirmPhone"
  ).textContent =
    reservation.phone;


  document.getElementById(
    "confirmPurpose"
  ).textContent =
    reservation.purpose;

}


// ==========================================
// 날짜 표시
// ==========================================

function formatDate(dateString) {

  const [
    year,
    month,
    day
  ] =
    dateString.split("-");


  return `${year}년 ${Number(month)}월 ${Number(day)}일`;

}


// ==========================================
// 이전
// ==========================================

document.getElementById(
  "backToReservation"
).addEventListener(
  "click",
  () => {

    showPage(reservationPage);

  }
);


document.getElementById(
  "backToUser"
).addEventListener(
  "click",
  () => {

    showPage(userPage);

  }
);


// ==========================================
// 반복 예약 날짜 생성
// ==========================================

function generateRecurringDateList(startDateStr, months, weekdays) {

  const start =
    new Date(
      `${startDateStr}T00:00:00`
    );


  const end =
    new Date(start);


  end.setMonth(
    end.getMonth() +
    months
  );


  // 체크된 요일이 없으면, 시작일의 요일로 자동 반복
  const targetDays =
    weekdays.length > 0
      ? weekdays
      : [start.getDay()];


  const dates = [];

  const current =
    new Date(start);


  while (current < end) {

    if (
      targetDays.includes(
        current.getDay()
      )
    ) {

      dates.push(
        dateToString(current)
      );

    }

    current.setDate(
      current.getDate() + 1
    );

  }


  return dates;

}


function getRecurringDates() {

  if (
    !reservation.isRecurring ||
    !reservation.date
  ) {

    // 일회성: 선택된 모든 날짜를 그대로 반환 (다중 선택)
    return [
      ...reservation.dates
    ];

  }

  return generateRecurringDateList(
    reservation.date,
    reservation.recurringMonths,
    reservation.recurringWeekdays
  );

}


// ==========================================
// 겹치는 예약 확인 (여러 날짜 한 번에)
// ==========================================

async function findConflictDates(dates, rooms, startTime, endTime) {

  const conflicts = new Set();

  if (!dates.length || !rooms.length || !startTime || !endTime) {
    return conflicts;
  }

  const sorted = [...dates].sort();

  const { data, error } =
    await supabaseClient
      .from("Reservations")
      .select("date, start_time, end_time")
      .eq("center", reservation.center)
      .in("room", rooms)
      .gte("date", sorted[0])
      .lte("date", sorted[sorted.length - 1]);

  if (error) {
    console.error("겹침 확인 오류:", error);
    return conflicts;
  }

  const dateSet = new Set(dates);

  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);

  (data || []).forEach(item => {

    if (
      dateSet.has(item.date) &&
      start < timeToMinutes(item.end_time) &&
      end > timeToMinutes(item.start_time)
    ) {
      conflicts.add(item.date);
    }

  });

  return conflicts;

}


function shortDate(dateString) {

  const d = new Date(`${dateString}T00:00:00`);

  const names = ["일", "월", "화", "수", "목", "금", "토"];

  return `${d.getMonth() + 1}/${d.getDate()}(${names[d.getDay()]})`;

}


// ==========================================
// 고정예약 날짜 미리보기
// ==========================================

let recurringPreviewToken = 0;

async function updateRecurringPreview() {

  const box =
    document.getElementById("recurringPreview");

  if (!box) return;

  if (!reservation.isRecurring) {

    box.hidden = true;

    return;

  }

  box.hidden = false;

  if (!reservation.date) {

    box.innerHTML =
      `<p class="preview-empty">캘린더에서 시작 날짜를 고르면 예약될 날짜가 여기에 표시돼요.</p>`;

    return;

  }

  const dates =
    getRecurringDates();

  const token = ++recurringPreviewToken;

  const render = conflicts => {

    if (token !== recurringPreviewToken) return;

    const chips =
      dates.map(date =>
        `<span class="preview-chip${conflicts.has(date) ? " conflict" : ""}">${shortDate(date)}</span>`
      ).join("");

    const timeKnown =
      reservation.startTime && reservation.endTime;

    box.innerHTML = `
      <p class="preview-title">총 <strong>${dates.length}회</strong> 예약돼요</p>
      <div class="preview-chips">${chips}</div>
      ${
        conflicts.size
          ? `<p class="preview-warn">빨간 날짜 ${conflicts.size}일은 이미 다른 예약이 있어요. 신청할 때 이 날짜를 빼고 예약할지 물어볼게요.</p>`
          : timeKnown
            ? `<p class="preview-ok">선택한 시간에 겹치는 예약이 없어요.</p>`
            : `<p class="preview-empty">시간을 고르면 겹치는 날짜를 확인해 드려요.</p>`
      }`;

  };

  render(new Set());

  if (reservation.startTime && reservation.endTime) {

    const conflicts =
      await findConflictDates(
        dates,
        reservation.rooms,
        reservation.startTime,
        reservation.endTime
      );

    render(conflicts);

  }

}


// ==========================================
// 예약 신청
// ==========================================

document.getElementById(
  "reserveButton"
).addEventListener(
  "click",
  async () => {

    const button =
      document.getElementById(
        "reserveButton"
      );


    button.disabled =
      true;

    button.textContent =
      "예약 저장 중...";


    try {

      let groupId = null;


      if (
        reservation.isRecurring
      ) {

        groupId =
          crypto.randomUUID();

      }


      const restoreButton = () => {
        button.disabled = false;
        button.textContent = "예약 신청하기";
      };


      const allDates =
        getRecurringDates();


      // 오늘 날짜의 이미 지난 시간은 예약 불가
      if (allDates.some(date => isPastSlot(date, reservation.startTime))) {

        showToast("이미 지난 시간이 포함돼 있어요. 시간을 다시 선택해주세요.");

        restoreButton();

        return;

      }


      // 신청 직전에 모든 날짜(고정예약은 반복되는 모든 날짜)의 겹침을 다시 확인
      const conflicts =
        await findConflictDates(
          allDates,
          reservation.rooms,
          reservation.startTime,
          reservation.endTime
        );

      let dates = allDates;

      if (conflicts.size > 0) {

        const remaining =
          allDates.filter(date => !conflicts.has(date));

        if (remaining.length === 0) {

          showToast("선택한 날짜와 시간은 이미 다른 예약이 있어요. 시간을 다시 선택해주세요.");

          restoreButton();

          return;

        }

        const ok =
          await showConfirm(
            "이미 예약이 있는 날짜가 있어요.\n" +
            [...conflicts].sort().map(shortDate).join(", ") +
            `\n\n이 날짜를 빼고 나머지 ${remaining.length}일만 예약할까요?`,
            "빼고 예약하기",
            "돌아가기"
          );

        if (!ok) {

          restoreButton();

          return;

        }

        dates = remaining;

      }


      // 날짜 × 공간(여러 개 선택 가능) 조합으로 저장
      const rows = [];

      dates.forEach(date => {

        reservation.rooms.forEach(room => {

          rows.push({

            center:
              reservation.center,

            room:
              room,

            date:
              date,

            start_time:
              reservation.startTime,

            end_time:
              reservation.endTime,

            people:
              reservation.people,

            user_name:
              reservation.userName,

            department:
              reservation.department,
            
            region:
              reservation.region,

            phone:
              reservation.phone,

            purpose:
              reservation.purpose,

            reservation_password:
              reservation.reservationPassword,

            is_recurring:
              reservation.isRecurring,

            recurring_months:
              reservation.isRecurring
                ? reservation.recurringMonths
                : null,

            recurring_group_id:
              groupId,
            
            recurring_weekdays:
              reservation.isRecurring
                ? reservation.recurringWeekdays
                : null
      

          });

        });

      });


      const {
        data,
        error
      } =
        await supabaseClient
          .from("Reservations")
          .insert(rows);

      console.log(
        "Supabase error:",
        error
      );


      if (error) {

        // 23P01: DB의 겹침 방지 규칙에 걸림 (그 사이 다른 사람이 예약)
        showToast(
          error.code === "23P01"
            ? "방금 다른 분이 같은 시간을 예약했어요. 시간을 다시 선택해주세요."
            : "예약 저장에 실패했습니다.\n\n" + (error.message || JSON.stringify(error))
        );


        button.disabled =
          false;

        button.textContent =
          "예약 신청하기";

        return;

      }


      const recurringText =
        reservation.isRecurring
          ? `<br>고정 사용 : ${reservation.recurringMonths}개월`
          : "";


      const dateSummary =
        reservation.isRecurring || reservation.dates.length <= 1
          ? formatDate(reservation.date)
          : `${formatDate(reservation.dates[0])} 외 ${reservation.dates.length - 1}일 (총 ${reservation.dates.length}건)`;

      const summary = `

        <strong>
          ${escapeHTML(reservation.center)}
          ·
          ${escapeHTML(reservation.room)}
        </strong>

        <br>

        ${dateSummary}

        <br>

        ${reservation.startTime}
        ~
        ${reservation.endTime}

        ${recurringText}

        <br>

        ${reservation.people}명

        <br><br>

        예약자 :
        ${escapeHTML(reservation.userName)}

        <br>

        부서 :
        ${escapeHTML(reservation.department)}

      `;


      document.getElementById(
        "completeSummary"
      ).innerHTML =
        summary;


      showPage(
        completePage
      );


    }

    catch (error) {

      console.error(
        "예약 처리 오류:",
        error
      );


      showToast(
        "예약 처리 중 문제가 발생했습니다.\n\n" +
        JSON.stringify(
          error,
          null,
          2
        )
      );


      button.disabled =
        false;

      button.textContent =
        "예약 신청하기";

    }

  }
);


// ==========================================
// 처음으로
// ==========================================

document.getElementById(
  "homeButton"
).addEventListener(
  "click",
  () => {

    location.reload();

  }
);


// ==========================================
// 로고
// ==========================================

document.getElementById(
  "logoHome"
).addEventListener(
  "click",
  () => {

    showPage(
      reservationPage
    );

  }
);

// ==========================================
// 내 예약정보 확인
// ==========================================

document.getElementById(
  "myReservationButton"
).addEventListener(
  "click",
  () => {
    showPage(
      myReservationPage
    );
  }
);

document.getElementById(
  "backToMyReservationForm"
).addEventListener(
  "click",
  backToMyReservationForm
);

document.getElementById(
  "backToMyReservationList"
).addEventListener(
  "click",
  backToMyReservationList
);

// ==========================================
// 홈으로 돌아가기
// ==========================================

document.getElementById(
  "backToHomeFromMyReservation"
).addEventListener(
  "click",
  () => {

    showPage(
      reservationPage
    );

  }
);

// ==========================================
// 조회 버튼 
// ==========================================

const checkMyReservationButton =
  document.getElementById(
    "checkMyReservationButton"
  );
checkMyReservationButton.addEventListener(
  "click",
  async (event) => {event.preventDefault();
    await checkMyReservations();
  }
);
// ======================================
// 내 예약 조회 
// ======================================

async function checkMyReservations() {

  const name =
    document.getElementById(
      "myReservationName"
    ).value.trim();

  const phone =
    document.getElementById(
      "myReservationPhone"
    ).value
    .replace(/-/g, "");

  const password =
    document.getElementById(
      "myReservationPassword"
    ).value.trim();

// ==========================================
// 입력값 확인 
// ==========================================

if (!name || !phone || !password) {

  showToast(
    "예약자 이름, 연락처, 예약 비밀번호를 입력해주세요."
  );
  return;}

// ==========================================
// Supabase에서 예약 정보 조회
// ==========================================
const todayStr = dateToString(new Date());

// 비밀번호 확인은 서버(get_my_reservations)에서 처리
const { data, error } =
    await supabaseClient
      .rpc("get_my_reservations", {
        p_name: name,
        p_phone: phone,
        p_password: password,
        p_from: todayStr
      });

  if (error) {
    console.error(
      "예약 조회 오류:",
      error);
    showToast(
      "예약 조회 중 오류가 발생했습니다."
    );
    return;
  }

  if (!data || data.length === 0) {
    showToast(
      "예약 정보가 없습니다. 입력하신 정보를 확인해주세요."
    );
    return;
  }

  console.log(
    "예약 조회 결과:",
    data
  );

  // 조회 결과 저장 (수정·취소 시 본인 확인에 다시 사용)
  myReservations = data;

  myReservationAuth = { name, phone, password };

  // 예약 정보 표시
  renderMyReservations(myReservations);
}

// ==========================================
// 내 예약 목록 표시
// ==========================================

function renderMyReservations(reservations) {

  const list =
    document.getElementById(
      "myReservationList"
    );

  if (!list) {

    console.error(
      "myReservationList 요소를 찾을 수 없습니다."
    );

    return;

  }


  list.innerHTML = "";


  // 예약이 없는 경우
  if (!reservations || reservations.length === 0) {

    list.innerHTML = `
      <div class="my-reservation-empty">
        조회된 예약 정보가 없습니다.
      </div>
    `;

    showPage(
      document.getElementById(
        "myReservationListPage"
      )
    );

    return;

  }


  // ==========================================
  // 1. 고정예약 / 일회성 예약 분리
  // ==========================================

  const recurringReservations = [];
  const singleReservations = [];

  reservations.forEach(item => {

    if (
      item.is_recurring &&
      item.recurring_group_id
    ) {

      recurringReservations.push(item);

    } else {

      singleReservations.push(item);

    }

  });


  // ==========================================
  // 2. 고정예약을 recurring_group_id 기준으로 묶기
  // ==========================================

  const recurringGroups = {};

  recurringReservations.forEach(item => {

    const groupId =
      item.recurring_group_id;

    if (!recurringGroups[groupId]) {

      recurringGroups[groupId] = [];

    }

    recurringGroups[groupId].push(item);

  });


  // ==========================================
  // 3. 통합된 예약 목록 만들기
  // ==========================================

  const groupedReservations = [];


  // 고정예약 그룹 추가
  Object.values(recurringGroups).forEach(group => {

    groupedReservations.push({
      type: "recurring",
      items: group
    });

  });


  // 일회성 예약 추가
  singleReservations.forEach(item => {

    groupedReservations.push({
      type: "single",
      items: [item]
    });

  });


  // 날짜순 정렬
  groupedReservations.sort((a, b) => {

    const dateA =
      a.items[0]?.date || "";

    const dateB =
      b.items[0]?.date || "";

    return dateA.localeCompare(dateB);

  });


  // ==========================================
  // 4. 카드 생성
  // ==========================================

  groupedReservations.forEach(group => {

    const first =
      group.items[0];


    const card =
      document.createElement("div");

    card.className =
      "my-reservation-card";


    // ==========================================
    // 일회성 예약
    // ==========================================

    if (group.type === "single") {

      const dateText =
        first.date
          ? formatDate(first.date)
          : "-";


      const timeText =
        first.start_time &&
        first.end_time
          ? `${first.start_time} ~ ${first.end_time}`
          : "-";


      const peopleText =
        first.people
          ? `${first.people}명`
          : "-";


      card.innerHTML = `

        <div class="my-reservation-card-top">

          <div>

            <div class="reservation-center">
              ${escapeHTML(
                first.center || "-"
              )}
            </div>

            <div class="reservation-room">
              ${escapeHTML(
                first.room || "-"
              )}
            </div>

          </div>


          <span class="reservation-status">
            일회성
          </span>

        </div>


        <div class="my-reservation-info">

          <div>
            <span>이용날짜</span>
            <strong>
              ${dateText}
            </strong>
          </div>


          <div>
            <span>이용시간</span>
            <strong>
              ${timeText}
            </strong>
          </div>


          <div>
            <span>이용인원</span>
            <strong>
              ${peopleText}
            </strong>
          </div>

        </div>


        <div class="my-reservation-extra">

          <div class="my-reservation-extra-row">

            <span>사용 목적</span>

            <strong>
              ${escapeHTML(
                first.purpose || "-"
              )}
            </strong>

          </div>


          <div class="my-reservation-extra-grid">

            <div>
              <span>예약자</span>
              <strong>
                ${escapeHTML(
                  first.user_name || "-"
                )}
              </strong>
            </div>


            <div>
              <span>부서</span>
              <strong>
                ${escapeHTML(
                  first.department || "-"
                )}
              </strong>
            </div>


            <div>
              <span>센터(지역)</span>
              <strong>
                ${escapeHTML(
                  first.region || "-"
                )}
              </strong>
            </div>


            <div>
              <span>연락처</span>
              <strong>
                ${escapeHTML(
                  first.phone || "-"
                )}
              </strong>
            </div>

          </div>

        </div>


        <button
          type="button"
          class="main-button"
          data-id="${first.id}"
        >
          예약 상세보기
        </button>

      `;

    }


    // ==========================================
    // 고정예약
    // ==========================================

    else {

      // ------------------------------------------
      // 이용 요일
      // ------------------------------------------

      const weekdayNames = [
        "일",
        "월",
        "화",
        "수",
        "목",
        "금",
        "토"
      ];


      let weekdays = [];


      if (
        Array.isArray(first.recurring_weekdays) &&
        first.recurring_weekdays.length > 0
      ) {

        weekdays =
          [...first.recurring_weekdays]
            .sort((a, b) => a - b)
            .map(day =>
              weekdayNames[Number(day)]
            );

      } else {

        // 반복요일 값이 없는 기존 예약 처리
        const fallbackDate =
          group.items
            .map(item => item.date)
            .sort()[0];

        if (fallbackDate) {

          const dateObj =
            new Date(
              `${fallbackDate}T00:00:00`
            );

          weekdays = [
            weekdayNames[
              dateObj.getDay()
            ]
          ];

        }

      }


      const weekdayText =
        weekdays.length > 0
          ? weekdays.join(", ")
          : "-";


      // ------------------------------------------
      // 이용 기간
      // ------------------------------------------

      const sortedDates =
        group.items
          .map(item => item.date)
          .filter(Boolean)
          .sort();


      const firstDate =
        sortedDates[0] || "";

      const lastDate =
        sortedDates[sortedDates.length - 1] || "";


      let periodText =
        "-";


      if (
        firstDate &&
        lastDate
      ) {

        periodText =
          `${formatDate(firstDate)} ~ ${formatDate(lastDate)}`;

      }


      // ------------------------------------------
      // 반복 개월
      // ------------------------------------------

      const recurringMonths =
        first.recurring_months
          ? `${first.recurring_months}개월`
          : "";


      if (recurringMonths) {

        periodText +=
          ` (${recurringMonths})`;

      }

      const rooms =
        [
          ...new Set(
            group.items
              .map(item => item.room)
              .filter(Boolean)
          )
        ];


      const roomText =
        rooms.length > 0
          ? rooms.join(" + ")
          : "-";

      const timeText =
        first.start_time &&
        first.end_time
          ? `${first.start_time} ~ ${first.end_time}`
          : "-";

      const peopleText =
        first.people
          ? `${first.people}명`
          : "-";


      card.innerHTML = `

        <div class="my-reservation-card-top">

          <div>

            <div class="reservation-center">
              ${escapeHTML(
                first.center || "-"
              )}
            </div>

            <div class="reservation-room">
              ${escapeHTML(
                roomText
              )}
            </div>

          </div>


          <span class="reservation-status">
            고정예약
          </span>

        </div>


        <div class="my-reservation-info">

          <div>

            <span>이용요일</span>

            <strong>
              ${escapeHTML(
                weekdayText
              )}
            </strong>

          </div>


          <div>

            <span>이용기간</span>

            <strong>
              ${escapeHTML(
                periodText
              )}
            </strong>

          </div>


          <div>

            <span>이용시간</span>

            <strong>
              ${escapeHTML(
                timeText
              )}
            </strong>

          </div>


          <div>

            <span>이용인원</span>

            <strong>
              ${peopleText}
            </strong>

          </div>

        </div>


        <div class="my-reservation-extra">

          <div class="my-reservation-extra-row">

            <span>사용 목적</span>

            <strong>
              ${escapeHTML(
                first.purpose || "-"
              )}
            </strong>

          </div>


          <div class="my-reservation-extra-grid">

            <div>

              <span>예약자</span>

              <strong>
                ${escapeHTML(
                  first.user_name || "-"
                )}
              </strong>

            </div>


            <div>

              <span>부서</span>

              <strong>
                ${escapeHTML(
                  first.department || "-"
                )}
              </strong>

            </div>


            <div>

              <span>센터(지역)</span>

              <strong>
                ${escapeHTML(
                  first.region || "-"
                )}
              </strong>

            </div>


            <div>

              <span>연락처</span>

              <strong>
                ${escapeHTML(
                  first.phone || "-"
                )}
              </strong>

            </div>

          </div>

        </div>


        <button
          type="button"
          class="main-button"
          data-id="${first.id}"
        >
          예약 상세보기
        </button>

      `;

    }


    // ==========================================
    // 상세보기 버튼
    // ==========================================

    const detailButton =
      card.querySelector(
        "button[data-id]"
      );


    if (detailButton) {

      detailButton.addEventListener(
        "click",
        () => {

          openMyReservationDetail(
            detailButton.dataset.id
          );

        }
      );

    }


    list.appendChild(card);

  });


  showPage(
    document.getElementById(
      "myReservationListPage"
    )
  );

}

function openMyReservationDetail(reservationId) {

  const reservation = myReservations.find(
    item => String(item.id) === String(reservationId)
  );

  if (!reservation) {
    showToast("예약 정보를 찾을 수 없습니다.");
    return;
  }

  renderMyReservationDetail(reservation);

}

function renderMyReservationDetail(r) {

  const detail =
    document.getElementById("myReservationDetail");

  const isRecurring =
    Boolean(
      r.is_recurring &&
      r.recurring_group_id
    );

  let dateSection = "";

  if (isRecurring) {

    const weekdayNames = [
      "일",
      "월",
      "화",
      "수",
      "목",
      "금",
      "토"
    ];

    const weekdays =
      Array.isArray(r.recurring_weekdays)
        ? r.recurring_weekdays
            .sort((a, b) => a - b)
            .map(day => weekdayNames[day])
            .join(", ")
        : "-";

    const startDate =
      r.date
        ? formatDate(r.date)
        : "-";

    const endDate =
      r.date
        ? (() => {

            const end =
              new Date(`${r.date}T00:00:00`);

            end.setMonth(
              end.getMonth() +
              Number(r.recurring_months || 1)
            );

            end.setDate(
              end.getDate() - 1
            );

            return formatDate(
              dateToString(end)
            );

          })()
        : "-";

    dateSection = `

      <div class="detail-row">
        <span>이용요일</span>
        <strong>${escapeHTML(weekdays)}</strong>
      </div>

      <div class="detail-row">
        <span>이용기간</span>
        <strong>
          ${escapeHTML(startDate)}
          ~
          ${escapeHTML(endDate)}
          (${Number(r.recurring_months || 1)}개월)
        </strong>
      </div>

    `;

  } else {

    dateSection = `

      <div class="detail-row">
        <span>이용날짜</span>
        <strong>
          ${r.date ? formatDate(r.date) : "-"}
        </strong>
      </div>

    `;

  }

  detail.innerHTML = `

    <div class="reservation-detail-box">

      <h2>예약 상세정보</h2>

      <div class="detail-row">
        <span>예약 유형</span>
        <strong>
          ${isRecurring ? "고정예약" : "일회성 예약"}
        </strong>
      </div>

      <div class="detail-row">
        <span>센터</span>
        <strong>
          ${escapeHTML(r.center || "-")}
        </strong>
      </div>

      <div class="detail-row">
        <span>공간</span>
        <strong>
          ${escapeHTML(r.room || "-")}
        </strong>
      </div>

      ${dateSection}

      <div class="detail-row">
        <span>이용시간</span>
        <strong>
          ${r.start_time || "-"} ~ ${r.end_time || "-"}
        </strong>
      </div>

      <div class="detail-row">
        <span>이용인원</span>
        <strong>
          ${r.people || "-"}명
        </strong>
      </div>

      <div class="detail-row">
        <span>예약자</span>
        <strong>
          ${escapeHTML(r.user_name || "-")}
        </strong>
      </div>

      <div class="detail-row">
        <span>부서</span>
        <strong>
          ${escapeHTML(r.department || "-")}
        </strong>
      </div>

      <div class="detail-row">
        <span>센터(지역)</span>
        <strong>
          ${escapeHTML(r.region || "-")}
        </strong>
      </div>

      <div class="detail-row">
        <span>연락처</span>
        <strong>
          ${escapeHTML(r.phone || "-")}
        </strong>
      </div>

      <div class="detail-row">
        <span>사용 목적</span>
        <strong>
          ${escapeHTML(r.purpose || "-")}
        </strong>
      </div>

      <div class="reservation-actions">

        <button
          type="button"
          class="sub-button"
          onclick="editMyReservation('${r.id}')"
        >
          예약 수정
        </button>

        <button
          type="button"
          class="delete-button"
          onclick="cancelMyReservation('${r.id}')"
        >
          예약 취소
        </button>

      </div>

    </div>
  `;


  document
    .querySelectorAll(".page")
    .forEach(page =>
      page.classList.remove("active")
    );

  const detailPage =
    document.getElementById(
      "myReservationDetailPage"
    );

  if (detailPage) {
    detailPage.classList.add("active");
  }

}

// ==========================================
// 내 예약 - 예약 수정
// ==========================================

function buildTimeOptions(centerInfo, selectedStart, selectedEnd) {

  const startMinutes =
    timeToMinutes(centerInfo.open);

  const closeMinutes =
    timeToMinutes(centerInfo.close);

  let startTimeOptions = "";

  for (
    let minute = startMinutes;
    minute < closeMinutes;
    minute += 30
  ) {

    const time =
      minutesToTime(minute);

    startTimeOptions += `
      <option
        value="${time}"
        ${time === selectedStart ? "selected" : ""}
      >
        ${time}
      </option>
    `;

  }

  let endTimeOptions = "";

  for (
    let minute = startMinutes + 30;
    minute <= closeMinutes;
    minute += 30
  ) {

    const time =
      minutesToTime(minute);

    endTimeOptions += `
      <option
        value="${time}"
        ${time === selectedEnd ? "selected" : ""}
      >
        ${time}
      </option>
    `;

  }

  return { startTimeOptions, endTimeOptions };

}


function editMyReservation(reservationId) {

  const target =
    myReservations.find(
      item => String(item.id) === String(reservationId)
    );

  if (!target) {

    showToast("예약 정보를 찾을 수 없습니다.");

    return;

  }


  const detail =
    document.getElementById("myReservationDetail");


  const centerInfo =
    centers[target.center];

  if (!centerInfo) {

    showToast("센터 정보를 찾을 수 없습니다.");

    return;

  }


  const isRecurring =
    Boolean(
      target.is_recurring &&
      target.recurring_group_id
    );

  const centerOptions = Object.keys(centers)
    .map(c => `<option value="${c}" ${c === target.center ? "selected" : ""}>${c}</option>`)
    .join("");

  const roomOptions = (roomsByCenter[target.center] || [])
    .map(room => `<option value="${room}" ${room === target.room ? "selected" : ""}>${room}</option>`)
    .join("");

  const { startTimeOptions, endTimeOptions } =
    buildTimeOptions(centerInfo, target.start_time, target.end_time);

  const weekdayNames = ["일", "월", "화", "수", "목", "금", "토"];

  const existingWeekdays =
    Array.isArray(target.recurring_weekdays)
      ? target.recurring_weekdays
      : [];

  const existingMonths =
    target.recurring_months || 1;

  const isStandardMonths =
    [1, 3, 6].includes(existingMonths);

  const weekdayCheckboxes = weekdayNames.map((name, index) => `
    <label class="weekday-check">
      <input type="checkbox" value="${index}" ${existingWeekdays.includes(index) ? "checked" : ""}>
      <span>${name}</span>
    </label>
  `).join("");


  detail.innerHTML = `

    <div class="reservation-detail-box">

      <h2>예약 수정</h2>


      <div class="detail-row">
        <span>센터</span>
        <select id="editReservationCenter">${centerOptions}</select>
      </div>


      <div class="detail-row">
        <span>공간</span>
        <select id="editReservationRoom">${roomOptions}</select>
      </div>


      <div class="detail-row">
        <span>예약유형</span>
        <select id="editReservationType">
          <option value="single" ${!isRecurring ? "selected" : ""}>일회성 사용</option>
          <option value="recurring" ${isRecurring ? "selected" : ""}>고정 사용</option>
        </select>
      </div>


      <div class="detail-row">
        <span id="editDateLabel">${isRecurring ? "시작일" : "날짜"}</span>

        <input
          type="date"
          id="editReservationDate"
          value="${target.date || ""}"
        >
      </div>


      <div id="editRecurringOptions" style="display:${isRecurring ? "block" : "none"};">

        <div class="detail-row">
          <span>반복 요일</span>
          <div id="editWeekdayCheckboxes" class="weekday-checkboxes">
            ${weekdayCheckboxes}
          </div>
        </div>

        <div class="detail-row">
          <span>반복 기간</span>
          <select id="editRecurringMonths">
            <option value="1" ${existingMonths === 1 ? "selected" : ""}>1개월</option>
            <option value="3" ${existingMonths === 3 ? "selected" : ""}>3개월</option>
            <option value="6" ${existingMonths === 6 ? "selected" : ""}>6개월</option>
            <option value="custom" ${!isStandardMonths ? "selected" : ""}>직접입력</option>
          </select>
          <input
            type="number"
            id="editRecurringMonthsCustom"
            min="1"
            max="24"
            value="${existingMonths}"
            style="display:${isStandardMonths ? "none" : "block"};"
          >
        </div>

        <p class="input-help">
          💡 반복 요일이나 기간을 바꾸면 오늘 이후의 예약이 새 조건으로 다시 만들어져요. (지난 예약은 그대로 남아요)
        </p>

      </div>


      <div class="detail-row">
        <span>시작시간</span>

        <select id="editReservationStart">
          ${startTimeOptions}
        </select>
      </div>


      <div class="detail-row">
        <span>종료시간</span>

        <select id="editReservationEnd">
          ${endTimeOptions}
        </select>
      </div>


      <div class="detail-row">
        <span>인원</span>

        <input
          type="number"
          id="editReservationPeople"
          min="1"
          max="${centerInfo.capacity}"
          value="${target.people || 1}"
        >
      </div>


      <div class="detail-row">
        <span>예약자</span>

        <input
          type="text"
          id="editReservationUserName"
          value="${escapeHTML(target.user_name || "")}"
        >
      </div>


      <div class="detail-row">
        <span>부서</span>

        <input
          type="text"
          id="editReservationDepartment"
          value="${escapeHTML(target.department || "")}"
        >
      </div>


      <div class="detail-row">
        <span>센터(지역)</span>

        <input
          type="text"
          id="editReservationRegion"
          value="${escapeHTML(target.region || "")}"
        >
      </div>


      <div class="detail-row">
        <span>연락처</span>

        <input
          type="tel"
          id="editReservationPhone"
          value="${escapeHTML(target.phone || "")}"
        >
      </div>


      <div class="detail-row">
        <span>사용 목적</span>

        <textarea
          id="editReservationPurpose"
          rows="4"
        >${escapeHTML(target.purpose || "")}</textarea>

      </div>


      <div class="reservation-actions">

        <button
          type="button"
          class="sub-button"
          onclick="saveMyReservation('${target.id}')"
        >
          수정 저장
        </button>


        <button
          type="button"
          class="delete-button"
          onclick="renderMyReservationDetailById('${target.id}')"
        >
          수정 취소
        </button>

      </div>

    </div>

  `;


  // 날짜가 과거로 가지 않도록 오늘 날짜 설정
  const dateInput =
    document.getElementById(
      "editReservationDate"
    );

  if (dateInput) {

    dateInput.min =
      dateToString(new Date());

  }


  // 센터를 바꾸면 공간 목록/운영시간을 새로 반영
  document.getElementById("editReservationCenter").addEventListener("change", (e) => {

    const newCenterInfo = centers[e.target.value];

    const roomSelect = document.getElementById("editReservationRoom");
    roomSelect.innerHTML = (roomsByCenter[e.target.value] || [])
      .map(room => `<option value="${room}">${room}</option>`)
      .join("");

    if (newCenterInfo) {

      const rebuilt = buildTimeOptions(
        newCenterInfo,
        document.getElementById("editReservationStart").value,
        document.getElementById("editReservationEnd").value
      );

      document.getElementById("editReservationStart").innerHTML = rebuilt.startTimeOptions;
      document.getElementById("editReservationEnd").innerHTML = rebuilt.endTimeOptions;

      document.getElementById("editReservationPeople").max = newCenterInfo.capacity;

    }

  });

  // 예약유형을 바꾸면 반복 옵션 표시 여부와 날짜 라벨을 전환
  document.getElementById("editReservationType").addEventListener("change", (e) => {
    const recurring = e.target.value === "recurring";

    document.getElementById("editRecurringOptions").style.display =
      recurring ? "block" : "none";

    document.getElementById("editDateLabel").textContent =
      recurring ? "시작일" : "날짜";
  });

  // 반복 기간을 "직접입력"으로 바꾸면 개월 수 입력칸을 표시
  document.getElementById("editRecurringMonths").addEventListener("change", (e) => {
    document.getElementById("editRecurringMonthsCustom").style.display =
      e.target.value === "custom" ? "block" : "none";
  });

}


// ==========================================
// 내 예약 - 수정된 예약 상세 다시 보기
// ==========================================

function renderMyReservationDetailById(reservationId) {

  const target =
    myReservations.find(
      item => String(item.id) === String(reservationId)
    );

  if (!target) {

    showToast("예약 정보를 찾을 수 없습니다.");

    return;

  }

  renderMyReservationDetail(target);

}


// ==========================================
// 내 예약 - 수정 저장
// ==========================================

async function saveMyReservation(reservationId) {

  const target =
    myReservations.find(
      item => String(item.id) === String(reservationId)
    );

  if (!target) {

    showToast("예약 정보를 찾을 수 없습니다.");

    return;

  }


  const center =
    document.getElementById("editReservationCenter").value;

  const room =
    document.getElementById("editReservationRoom").value;

  const isRecurring =
    document.getElementById("editReservationType").value === "recurring";

  const startDate =
    document.getElementById("editReservationDate").value;

  const startTime =
    document.getElementById("editReservationStart").value;

  const endTime =
    document.getElementById("editReservationEnd").value;

  const people =
    Number(document.getElementById("editReservationPeople").value);

  const userName =
    document.getElementById("editReservationUserName").value.trim();

  const department =
    document.getElementById("editReservationDepartment").value.trim();

  const region =
    document.getElementById("editReservationRegion").value.trim();

  const phone =
    document.getElementById("editReservationPhone").value
      .replace(/-/g, "")
      .trim();

  const purpose =
    document.getElementById("editReservationPurpose").value.trim();

  const weekdays =
    isRecurring
      ? Array.from(
          document.querySelectorAll("#editWeekdayCheckboxes input:checked")
        ).map(el => Number(el.value))
      : [];

  const monthsSelect =
    document.getElementById("editRecurringMonths");

  const months =
    isRecurring
      ? (monthsSelect.value === "custom"
          ? Math.max(1, Math.min(24, Number(document.getElementById("editRecurringMonthsCustom").value) || 1))
          : Number(monthsSelect.value))
      : 1;


  // =========================
  // 기본 입력 확인
  // =========================

  if (!center || !room) {

    showToast("센터와 공간을 선택해주세요.");

    return;

  }


  if (!startDate) {

    showToast("날짜를 선택해주세요.");

    return;

  }


  if (!startTime || !endTime) {

    showToast("시작시간과 종료시간을 선택해주세요.");

    return;

  }


  if (
    timeToMinutes(endTime) <=
    timeToMinutes(startTime)
  ) {

    showToast(
      "종료시간은 시작시간보다 늦어야 합니다."
    );

    return;

  }


  if (
    !people ||
    people < 1
  ) {

    showToast("이용 인원을 확인해주세요.");

    return;

  }


  if (
    !userName ||
    !department ||
    !region ||
    !phone ||
    !purpose
  ) {

    showToast("예약자 정보를 모두 입력해주세요.");

    return;

  }


  if (!isValidPhone(phone)) {

    showToast("연락처를 010-1234-5678 형식으로 입력해주세요.");

    return;

  }


  if (isPastSlot(startDate, startTime)) {

    showToast("이미 지난 시간이에요. 시작시간을 다시 선택해주세요.");

    return;

  }


  const centerInfo =
    centers[center];


  if (
    centerInfo &&
    people > centerInfo.capacity
  ) {

    showToast(
      `${center}은 최대 ${centerInfo.capacity}명까지 이용할 수 있습니다.`
    );

    return;

  }


  const dates =
    isRecurring
      ? generateRecurringDateList(startDate, months, weekdays)
      : [startDate];


  if (dates.length === 0) {

    showToast(
      "생성할 예약 날짜가 없습니다. 반복 요일과 기간을 확인해주세요."
    );

    return;

  }


  const oldGroupId =
    target.recurring_group_id;

  // 이번 수정으로 대체될 기존 예약(오늘 이후 것만 캐시되어 있음)
  const excludedIds =
    (target.is_recurring && oldGroupId
      ? myReservations.filter(item => item.recurring_group_id === oldGroupId)
      : [target]
    ).map(item => String(item.id));


  // =========================
  // 예약 충돌 확인
  // =========================

  const {
    data: conflictData,
    error: conflictError
  } =
    await supabaseClient
      .from("Reservations")
      .select(
        "id, date, start_time, end_time"
      )
      .eq(
        "center",
        center
      )
      .eq(
        "room",
        room
      )
      .in(
        "date",
        dates
      );


  if (conflictError) {

    console.error(
      "예약 충돌 확인 오류:",
      conflictError
    );

    showToast(
      "예약 가능 여부를 확인하는 중 오류가 발생했습니다."
    );

    return;

  }


  const hasConflict =
    (conflictData || []).some(item => {

      if (excludedIds.includes(String(item.id))) {
        return false;
      }

      const bookedStart =
        timeToMinutes(
          item.start_time
        );

      const bookedEnd =
        timeToMinutes(
          item.end_time
        );

      const newStart =
        timeToMinutes(
          startTime
        );

      const newEnd =
        timeToMinutes(
          endTime
        );

      return (
        newStart < bookedEnd &&
        newEnd > bookedStart
      );

    });


  if (hasConflict) {

    showToast(
      "선택한 날짜와 시간 중 이미 예약된 것이 있습니다."
    );

    return;

  }


  // =========================
  // 기존 예약(오늘 이후) 교체 → 서버에서 본인 확인 후 한 번에 처리
  // =========================

  const todayStr =
    dateToString(new Date());

  const newGroupId =
    isRecurring
      ? crypto.randomUUID()
      : null;

  const rows =
    dates.map(date => ({

      center,
      room,
      date,

      start_time: startTime,
      end_time: endTime,

      people,

      user_name: userName,
      department,
      region,
      phone,
      purpose,

      is_recurring: isRecurring,
      recurring_months: isRecurring ? months : null,
      recurring_group_id: newGroupId,
      recurring_weekdays: isRecurring ? weekdays : null

    }));


  const {
    data: insertedRows,
    error: insertError
  } =
    await supabaseClient
      .rpc("update_my_reservation", {
        p_id: target.id,
        p_name: myReservationAuth?.name,
        p_phone: myReservationAuth?.phone,
        p_password: myReservationAuth?.password,
        p_from: todayStr,
        p_rows: rows
      });


  if (insertError) {

    console.error(
      "예약 수정(생성) 오류:",
      insertError
    );

    showToast(
      insertError.code === "23P01"
        ? "방금 다른 분이 같은 시간을 예약했어요. 시간을 다시 선택해주세요."
        : "예약 수정에 실패했습니다.\n\n" + (insertError.message || JSON.stringify(insertError))
    );

    return;

  }


  // =========================
  // 현재 조회 목록 갱신
  // =========================

  // 이름·연락처를 바꿨다면 이후 수정·취소도 바뀐 정보로 본인 확인
  myReservationAuth = {
    ...myReservationAuth,
    name: userName,
    phone
  };

  myReservations =
    myReservations.filter(
      item => !excludedIds.includes(String(item.id))
    );

  myReservations =
    myReservations.concat(insertedRows || []);


  showToast(
    "예약 정보가 수정되었습니다."
  );


  const nextTarget =
    (insertedRows || [])[0];

  if (nextTarget) {

    renderMyReservationDetail(nextTarget);

  } else {

    renderMyReservations(myReservations);

  }

}

// ==========================================
// 내 예약 - 예약 취소
// ==========================================

// 아직 시작하지 않은 예약인지 (서버 cancel_my_reservation 과 같은 기준)
function isUpcomingReservation(r) {

  const today = todayString();

  return (
    r.date > today ||
    (r.date === today &&
      timeToMinutes(r.start_time) > nowMinutes())
  );

}


async function cancelMyReservation(reservationId) {

  const target =
    myReservations.find(
      item =>
        String(item.id) === String(reservationId)
    );


  if (!target) {

    showToast(
      "예약 정보를 찾을 수 없습니다."
    );

    return;

  }


  // ==========================================
  // 고정예약 여부 확인
  // ==========================================

  const isRecurring =
    Boolean(
      target.is_recurring &&
      target.recurring_group_id
    );

  let choice;

  if (isRecurring) {

    const upcomingCount =
      myReservations.filter(
        item =>
          item.recurring_group_id ===
            target.recurring_group_id &&
          isUpcomingReservation(item)
      ).length;

    if (!upcomingCount) {

      showToast(
        "이 고정예약은 남은 일정이 없습니다.\n\n" +
        "이미 지난 일정은 기록으로 남아 취소할 수 없습니다."
      );

      return;

    }

    choice =
      await showConfirm(
        "고정예약의 남은 일정을 취소할까요?\n\n" +
        `오늘 이후 남은 ${upcomingCount}건이 취소됩니다.\n` +
        "이미 지난 일정은 기록으로 그대로 남습니다.",
        "남은 일정 취소",
        "돌아가기"
      );

  } else {

    choice =
      await showConfirm(
        "이 예약을 취소할까요?",
        "예약 취소",
        "돌아가기"
      );

  }


  if (!choice) {

    return;

  }


  // ==========================================
  // Supabase 삭제 요청
  // (서버에서 본인 확인 후, 고정예약이면 그룹 중 아직 시작 안 한 일정만 / 일회성이면 1건 삭제)
  // ==========================================

  const {
    data: deletedCount,
    error
  } =
    await supabaseClient
      .rpc("cancel_my_reservation", {
        p_id: target.id,
        p_name: myReservationAuth?.name,
        p_phone: myReservationAuth?.phone,
        p_password: myReservationAuth?.password
      });


  // ==========================================
  // 삭제 오류
  // ==========================================

  if (error) {

    console.error(
      "예약 취소 오류:",
      error
    );

    showToast(
      "예약 취소에 실패했습니다.\n\n" +
      error.message
    );

    return;

  }


  // ==========================================
  // 실제 삭제된 데이터 확인
  // ==========================================

  if (!deletedCount) {

    console.error(
      "삭제된 예약이 없습니다.",
      {
        reservationId:
          reservationId,

        recurringGroupId:
          target.recurring_group_id,

        isRecurring:
          isRecurring
      }
    );


    showToast(
      "예약 삭제가 처리되지 않았습니다.\n\n" +
      "다시 조회한 뒤 시도해주세요."
    );

    return;

  }


  // ==========================================
  // 현재 목록에서도 제거
  // ==========================================

  if (isRecurring) {

    myReservations =
      myReservations.filter(
        item =>
          item.recurring_group_id !==
            target.recurring_group_id ||
          !isUpcomingReservation(item)
      );

  } else {

    myReservations =
      myReservations.filter(
        item =>
          String(item.id) !==
          String(reservationId)
      );

  }


  // ==========================================
  // 완료 메시지
  // ==========================================

  if (isRecurring) {

    showToast(
      `고정예약의 남은 일정 ${deletedCount}건이 취소되었습니다.\n` +
      "지난 일정은 기록으로 남아 있습니다."
    );

  } else {

    showToast(
      "예약이 취소되었습니다."
    );

  }


  // ==========================================
  // 남은 예약 목록 표시
  // ==========================================

  renderMyReservations(
    myReservations
  );

}


// ==========================================
// 예약 목록 → 예약 조회 화면으로
// ==========================================

function backToMyReservationForm() {

  showPage(
    document.getElementById(
      "myReservationPage"
    )
  );
}
function backToMyReservationList() {

  showPage(
    document.getElementById(
      "myReservationListPage"
    )
  );
}

// ==========================================
// 초기 실행
// ==========================================

updatePeople();

renderCalendar();

updateSelectedDatesUI();

renderTimeSlots();

updateDuration();

updateQuickTime();

validateReservation();


// ==========================================
// 문의하기
// ==========================================

(function setupInquiry() {

  const modal = document.getElementById("inquiryModal");
  const form = document.getElementById("inquiryForm");
  const openButton = document.getElementById("inquiryButton");

  if (!modal || !form || !openButton) return;

  const typeEl = document.getElementById("inquiryType");
  const deptEl = document.getElementById("inquiryDepartment");
  const nameEl = document.getElementById("inquiryName");
  const phoneEl = document.getElementById("inquiryPhone");
  const contentEl = document.getElementById("inquiryContent");
  const countEl = document.getElementById("inquiryCount");
  const submitEl = document.getElementById("inquirySubmit");

  const fields = [typeEl, deptEl, nameEl, phoneEl, contentEl];

  const isDirty = () =>
    fields.some(el => el.value.trim() !== "");

  function openInquiry() {
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    typeEl.focus();
  }

  function closeInquiry(reset = false) {
    modal.hidden = true;
    document.body.style.overflow = "";
    if (reset) {
      form.reset();
      countEl.textContent = "0";
      fields.forEach(el => el.classList.remove("has-error"));
    }
  }

  async function askClose() {
    if (!isDirty()) {
      closeInquiry(true);
      return;
    }
    const ok = await showConfirm(
      "작성 중인 문의가 있어요.\n창을 닫으면 입력한 내용이 사라집니다.",
      "닫기",
      "계속 작성"
    );
    if (ok) closeInquiry(true);
  }

  openButton.addEventListener("click", openInquiry);

  modal.addEventListener("click", event => {
    if (event.target === modal || event.target.closest("[data-inquiry-close]")) {
      askClose();
    }
  });

  document.addEventListener("keydown", event => {
    // 다른 확인창이 위에 떠 있으면 그쪽이 먼저 처리
    if (event.key === "Escape" && !modal.hidden && !document.querySelector(".confirm-overlay")) {
      askClose();
    }
  });

  contentEl.addEventListener("input", () => {
    countEl.textContent = String(contentEl.value.length);
  });

  fields.forEach(el =>
    el.addEventListener("input", () => el.classList.remove("has-error"))
  );

  form.addEventListener("submit", async event => {

    event.preventDefault();

    const missing = [];
    if (!typeEl.value) missing.push([typeEl, "문의유형"]);
    if (!deptEl.value) missing.push([deptEl, "부서"]);
    if (!contentEl.value.trim()) missing.push([contentEl, "문의내용"]);

    if (missing.length) {
      missing.forEach(([el]) => el.classList.add("has-error"));
      await showToast(`${missing.map(([, label]) => label).join(", ")}을(를) 입력해주세요.`);
      missing[0][0].focus();
      return;
    }

    submitEl.disabled = true;
    submitEl.textContent = "보내는 중...";

    const { error } = await supabaseClient.rpc("submit_inquiry", {
      p_type: typeEl.value,
      p_department: deptEl.value,
      p_name: nameEl.value.trim(),
      p_phone: phoneEl.value.trim(),
      p_content: contentEl.value.trim()
    });

    submitEl.disabled = false;
    submitEl.textContent = "보내기";

    if (error) {
      console.error("문의 접수 오류:", error);
      showToast("문의 접수에 실패했습니다.\n\n" + (error.message || "잠시 후 다시 시도해주세요."));
      return;
    }

    closeInquiry(true);

    showToast(
      "소중한 의견 감사합니다! 🙏\n\n" +
      "문의가 정상적으로 접수되었어요.\n" +
      "확인 후 빠르게 도움드릴게요."
    );

  });

})();
