// 배경색 옵션 (이름: 색상값)
const BACKGROUND_COLORS = {
  "기본 (연회색)": "#f5f5f7",
  "하늘색": "#dbeafe",
  "민트": "#d1fae5",
  "레몬": "#fef9c3",
  "피치": "#ffe4e6",
  "라벤더": "#ede9fe",
  "다크": "#1f2937",
};

// 글자색 옵션 — 7개 유지
const TEXT_COLORS = {
  "기본 (검정)": "#1d1d1f",
  "빨강": "#dc2626",
  "주황": "#ea580c",
  "초록": "#16a34a",
  "파랑": "#2563eb",
  "보라": "#7c3aed",
  "흰색": "#ffffff",
};

const bgSelect = document.getElementById("bg-select");
const textSelect = document.getElementById("text-select");
const greeting = document.getElementById("greeting");

// 색상 객체를 바탕으로 <option> 생성
function fillOptions(selectEl, colors) {
  Object.entries(colors).forEach(([name, value]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = name;
    selectEl.appendChild(option);
  });
}

fillOptions(bgSelect, BACKGROUND_COLORS);
fillOptions(textSelect, TEXT_COLORS);

// 배경색 변경
bgSelect.addEventListener("change", (event) => {
  document.body.style.backgroundColor = event.target.value;
});

// 글자색 변경
textSelect.addEventListener("change", (event) => {
  greeting.style.color = event.target.value;
});
