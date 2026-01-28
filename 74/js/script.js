document.addEventListener("DOMContentLoaded", () => {

  const calendarDiv = document.getElementById("calendar");
  const prevBtn = document.getElementById("prevMonth");
  const nextBtn = document.getElementById("nextMonth");
  const monthlyTotal = document.getElementById("monthlyTotal");

  const monthNames = ["1月","2月","3月","4月","5月","6月","7月","8月","9月","10月","11月","12月"];
  const daysOfWeek = ["日","月","火","水","木","金","土"];
  const daysInMonth = [31,28,31,30,31,30,31,31,30,31,30,31];

  let currentMonth = new Date().getMonth();
  const year = new Date().getFullYear();

  let selectedDate = "";
  let startTime = null;
  let studyInterval = null;
  let currentTimeInterval = null;

  const today = new Date();
  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth();
  const todayDate = today.getDate();

  // ==========================
  // LocalStorage安全取得
  // ==========================
  function getStudyData() {
    let data = JSON.parse(localStorage.getItem("studyData") || "[]");
    if (!Array.isArray(data)) data = [];
    // date がない不正データは削除
    return data.filter(d => d && d.date);
  }

  function saveStudyData(data){
    localStorage.setItem("studyData", JSON.stringify(data));
  }

  // ==========================
  // 月ごとの合計学習時間表示
  // ==========================
  function updateMonthlyTotal(month){
    const studyData = getStudyData();
    const monthKey = `${year}-${String(month+1).padStart(2,"0")}`;
    let totalMs = 0;

    studyData.forEach(record => {
      if (!record.date.startsWith(monthKey)) return;
      const match = record.duration.match(/(\d+)分(\d+)秒/);
      if(match){
        const minutes = parseInt(match[1]);
        const seconds = parseInt(match[2]);
        totalMs += minutes*60000 + seconds*1000;
      }
    });

    const totalMinutes = Math.floor(totalMs/60000);
    const totalSeconds = Math.floor((totalMs%60000)/1000);

    if(monthlyTotal){
      monthlyTotal.textContent = `今月の合計学習時間：${totalMinutes}分${totalSeconds}秒`;
    }
  }

  // ==========================
  // カレンダー描画
  // ==========================
  function renderCalendar(month){
    calendarDiv.innerHTML = "";
    const table = document.createElement("table");

    // キャプション
    const caption = document.createElement("caption");
    caption.textContent = `${year}年 ${monthNames[month]}`;
    table.appendChild(caption);

    // 曜日ヘッダー
    const thead = document.createElement("thead");
    const trHead = document.createElement("tr");
    daysOfWeek.forEach((day,i)=>{
      const th = document.createElement("th");
      th.textContent = day;
      if(i===0) th.classList.add("sun");
      if(i===6) th.classList.add("sat");
      trHead.appendChild(th);
    });
    thead.appendChild(trHead);
    table.appendChild(thead);

    // 日付部分
    const tbody = document.createElement("tbody");
    let tr = document.createElement("tr");
    const firstDay = new Date(year, month, 1).getDay();
    const studyData = getStudyData();

    // 空白セル
    for(let i=0;i<firstDay;i++) tr.appendChild(document.createElement("td"));

    const lastDate = daysInMonth[month];
    for(let day=1; day<=lastDate; day++){
      const td = document.createElement("td");
      const span = document.createElement("span");
      span.textContent = day;
      span.classList.add("day-number");
      td.appendChild(span);

      const weekday = (firstDay + day - 1)%7;
      if(weekday===0) td.classList.add("sun");
      if(weekday===6) td.classList.add("sat");
      if(year===todayYear && month===todayMonth && day===todayDate) td.classList.add("today");

      const dateKey = `${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;

      // 学習済み日は小丸表示
      if(studyData.some(d=>d.date===dateKey)){
        const dot = document.createElement("span");
        dot.classList.add("completed-dot");
        td.appendChild(dot);
      }

      // 日付クリック
      td.addEventListener("click", ()=>{
        selectedDate = dateKey;
        const panel = document.getElementById("studyPanel");
        if(panel) panel.style.display="block";
        const selectedHeader = document.getElementById("selectedDate");
        if(selectedHeader) selectedHeader.textContent = `${year}年${month+1}月${day}日の学習`;

        const ul = document.getElementById("studyTime");
        if(ul) {
          ul.innerHTML = "";
          studyData.filter(d=>d.date===selectedDate).forEach(r=>{
            const li = document.createElement("li");
            li.textContent = `${r.start}~${r.end} (${r.duration})`;
            ul.appendChild(li);
          });
        }
      });

      tr.appendChild(td);
      if((firstDay + day)%7 === 0){
        tbody.appendChild(tr);
        tr = document.createElement("tr");
      }
    }

    tbody.appendChild(tr);
    table.appendChild(tbody);
    calendarDiv.appendChild(table);

    // 月合計更新
    updateMonthlyTotal(month);
  }

  // ==========================
  // 前月/次月
  // ==========================
  prevBtn.addEventListener("click", ()=>{
    currentMonth = (currentMonth + 11)%12;
    renderCalendar(currentMonth);
  });
  nextBtn.addEventListener("click", ()=>{
    currentMonth = (currentMonth + 1)%12;
    renderCalendar(currentMonth);
  });

  // ==========================
  // 学習開始
  // ==========================
  document.getElementById("startStudy")?.addEventListener("click", ()=>{
    if(!selectedDate) return;
    startTime = new Date();

    if(studyInterval) clearInterval(studyInterval);

    studyInterval = setInterval(()=>{
      const now = new Date();
      const diffMs = now - startTime;
      const minutes = Math.floor(diffMs/60000);
      const seconds = Math.floor((diffMs%60000)/1000);

      const studyData = getStudyData();
      const ul = document.getElementById("studyTime");
      if(!ul) return;
      ul.innerHTML = "";

      // 過去履歴
      studyData.filter(d=>d.date===selectedDate).forEach(r=>{
        const li = document.createElement("li");
        li.textContent = `${r.start}~${r.end} (${r.duration})`;
        ul.appendChild(li);
      });

      // 学習中
      const liCurrent = document.createElement("li");
      liCurrent.textContent = `学習中：${minutes}分${seconds}秒`;
      ul.appendChild(liCurrent);

    },1000);
  });

  // ==========================
  // 学習終了
  // ==========================
  document.getElementById("endStudy")?.addEventListener("click", ()=>{
    if(!startTime){
      alert("先に学習開始を押してください");
      return;
    }

    if(studyInterval) clearInterval(studyInterval);
    studyInterval = null;

    const endTime = new Date();
    const diffMs = endTime - startTime;
    const minutes = Math.floor(diffMs/60000);
    const seconds = Math.floor((diffMs%60000)/1000);
    const durationText = `${minutes}分${seconds}秒`;

    const startStr = `${String(startTime.getHours()).padStart(2,"0")}:${String(startTime.getMinutes()).padStart(2,"0")}:${String(startTime.getSeconds()).padStart(2,"0")}`;
    const endStr = `${String(endTime.getHours()).padStart(2,"0")}:${String(endTime.getMinutes()).padStart(2,"0")}:${String(endTime.getSeconds()).padStart(2,"0")}`;

    const studyData = getStudyData();
    studyData.push({
      date: selectedDate,
      start: startStr,
      end: endStr,
      duration: durationText
    });
    saveStudyData(studyData);

    // 履歴再表示
    const ul = document.getElementById("studyTime");
    if(ul){
      ul.innerHTML = "";
      studyData.filter(d=>d.date===selectedDate).forEach(r=>{
        const li = document.createElement("li");
        li.textContent = `${r.start}~${r.end} (${r.duration})`;
        ul.appendChild(li);
      });
    }

    startTime = null;
    renderCalendar(currentMonth);
  });

  // 初期表示
  renderCalendar(currentMonth);

});
