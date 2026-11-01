export type HowToLang = "uk" | "en" | "pl" | "ro";

export type HowToCopy = {
  stepOf: (step: number, total: number) => string;
  chooseTitle: string;
  zlecenie: string;
  zlecenieHint: string;
  umowa: string;
  umowaHint: string;
  startButton: string;
  entryTitle: string;
  pointsLabel: string;
  startLabel: string;
  endLabel: string;
  saveButton: string;
  resultTitle: string;
  unit: string;
  levelWord: string;
  perHour: string;
  monthLabel: string;
  scheduleTitle: string;
  weekdays: string[];
  overtimeNote: string;
  finalTitle: string;
  finalCta: string;
  defaultsTitle: string;
  defaultsRows: [string, string][];
  nextLevelNote: string;
  moneyTitle: string;
  moneyRows: [string, string][];
  moneyTotalLabel: string;
  dayOffTitle: string;
  dayOffRows: [string, string][];
  dayOffNote: string;
};

export const howToCopy: Record<HowToLang, HowToCopy> = {
  uk: {
    defaultsTitle: "Пороги й ставки вже підставлені",
    defaultsRows: [["Видайність", "Пункти"], ["Оплата", "За годину"], ["Нічний бонус", "Вимкнено"]],
    nextLevelNote: "До порогу 3 ще 8 пунктів/год",
    moneyTitle: "Видно, з чого складається зарплата",
    moneyRows: [["Ставка за порогом", "4 620 PLN"], ["Нічні години · 16 год", "+87 PLN"], ["Надгодини · 6 год", "+366 PLN"]],
    moneyTotalLabel: "Разом за місяць",
    dayOffTitle: "Вийшов у вихідний? Це теж рахується",
    dayOffRows: [["Годин у вихідні", "8 год"], ["Доплата 100%", "≈ 425 PLN"], ["Виплата після", "1 січня"]],
    dayOffNote: "Для umowa o pracę — за розрахунковий період",
    stepOf: (step, total) => `Крок ${step} з ${total}`,
    chooseTitle: "Обери, як ти працюєш",
    zlecenie: "Zlecenie",
    zlecenieHint: "Ставка залежить від видайності",
    umowa: "Umowa o pracę",
    umowaHint: "Оклад плюс акордова премія",
    startButton: "Все так — почати",
    entryTitle: "Після зміни внеси пункти й години",
    pointsLabel: "Кількість пунктів",
    startLabel: "Початок",
    endLabel: "Кінець",
    saveButton: "Зберегти запис",
    resultTitle: "Одразу бачиш поріг і заробіток",
    unit: "пунктів/год",
    levelWord: "Поріг",
    perHour: "PLN/год",
    monthLabel: "За місяць",
    scheduleTitle: "Задай графік — надгодини порахуються самі",
    weekdays: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"],
    overtimeNote: "Зміна 18–02, працював до 04 → +2 год надгодин",
    finalTitle: "Це все. Пробуй",
    finalCta: "Почати безкоштовно",
  },
  en: {
    defaultsTitle: "Thresholds and rates are already filled in",
    defaultsRows: [["Productivity", "Points"], ["Pay", "Per hour"], ["Night bonus", "Off"]],
    nextLevelNote: "8 points/h more to level 3",
    moneyTitle: "See what your pay is made of",
    moneyRows: [["Threshold rate", "4,620 PLN"], ["Night hours · 16 h", "+87 PLN"], ["Overtime · 6 h", "+366 PLN"]],
    moneyTotalLabel: "Month total",
    dayOffTitle: "Worked on a day off? That counts too",
    dayOffRows: [["Day-off hours", "8 h"], ["100% supplement", "≈ 425 PLN"], ["Paid after", "1 January"]],
    dayOffNote: "For umowa o pracę — per settlement period",
    stepOf: (step, total) => `Step ${step} of ${total}`,
    chooseTitle: "Choose how you work",
    zlecenie: "Zlecenie",
    zlecenieHint: "Rate depends on productivity",
    umowa: "Umowa o pracę",
    umowaHint: "Salary plus piece-rate bonus",
    startButton: "Looks right — start",
    entryTitle: "After a shift, add points and hours",
    pointsLabel: "Points",
    startLabel: "Start",
    endLabel: "End",
    saveButton: "Save entry",
    resultTitle: "See your threshold and pay right away",
    unit: "points/h",
    levelWord: "Level",
    perHour: "PLN/h",
    monthLabel: "This month",
    scheduleTitle: "Set your schedule — overtime counts itself",
    weekdays: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
    overtimeNote: "Shift 18–02, worked till 04 → +2 h overtime",
    finalTitle: "That's it. Give it a try",
    finalCta: "Start for free",
  },
  pl: {
    defaultsTitle: "Progi i stawki są już uzupełnione",
    defaultsRows: [["Wydajność", "Punkty"], ["Płaca", "Za godzinę"], ["Dodatek nocny", "Wyłączony"]],
    nextLevelNote: "Do progu 3 brakuje 8 pkt/h",
    moneyTitle: "Widać, z czego składa się pensja",
    moneyRows: [["Stawka z progu", "4 620 PLN"], ["Godziny nocne · 16 h", "+87 PLN"], ["Nadgodziny · 6 h", "+366 PLN"]],
    moneyTotalLabel: "Razem w miesiącu",
    dayOffTitle: "Praca w dzień wolny? To też się liczy",
    dayOffRows: [["Godziny w wolne", "8 h"], ["Dodatek 100%", "≈ 425 PLN"], ["Wypłata po", "1 stycznia"]],
    dayOffNote: "Dla umowy o pracę — za okres rozliczeniowy",
    stepOf: (step, total) => `Krok ${step} z ${total}`,
    chooseTitle: "Wybierz, jak pracujesz",
    zlecenie: "Zlecenie",
    zlecenieHint: "Stawka zależy od wydajności",
    umowa: "Umowa o pracę",
    umowaHint: "Pensja plus premia akordowa",
    startButton: "Wszystko się zgadza — start",
    entryTitle: "Po zmianie wpisz punkty i godziny",
    pointsLabel: "Liczba punktów",
    startLabel: "Początek",
    endLabel: "Koniec",
    saveButton: "Zapisz wpis",
    resultTitle: "Od razu widzisz próg i zarobek",
    unit: "pkt/h",
    levelWord: "Próg",
    perHour: "PLN/h",
    monthLabel: "W tym miesiącu",
    scheduleTitle: "Ustaw grafik — nadgodziny policzą się same",
    weekdays: ["Pn", "Wt", "Śr", "Cz", "Pt", "Sb", "Nd"],
    overtimeNote: "Zmiana 18–02, praca do 04 → +2 h nadgodzin",
    finalTitle: "To wszystko. Spróbuj",
    finalCta: "Zacznij za darmo",
  },
  ro: {
    defaultsTitle: "Pragurile și tarifele sunt deja completate",
    defaultsRows: [["Productivitate", "Puncte"], ["Plată", "Pe oră"], ["Bonus de noapte", "Oprit"]],
    nextLevelNote: "Încă 8 puncte/oră până la pragul 3",
    moneyTitle: "Vezi din ce e format salariul",
    moneyRows: [["Tarif după prag", "4 620 PLN"], ["Ore de noapte · 16 h", "+87 PLN"], ["Ore suplimentare · 6 h", "+366 PLN"]],
    moneyTotalLabel: "Total pe lună",
    dayOffTitle: "Ai lucrat în zi liberă? Se pune și asta",
    dayOffRows: [["Ore în zile libere", "8 h"], ["Supliment 100%", "≈ 425 PLN"], ["Plătit după", "1 ianuarie"]],
    dayOffNote: "Pentru umowa o pracę — pe perioada de decontare",
    stepOf: (step, total) => `Pasul ${step} din ${total}`,
    chooseTitle: "Alege cum lucrezi",
    zlecenie: "Zlecenie",
    zlecenieHint: "Tariful depinde de productivitate",
    umowa: "Umowa o pracę",
    umowaHint: "Salariu plus bonus în acord",
    startButton: "E corect — începe",
    entryTitle: "După tură, introdu punctele și orele",
    pointsLabel: "Puncte",
    startLabel: "Început",
    endLabel: "Sfârșit",
    saveButton: "Salvează",
    resultTitle: "Vezi imediat pragul și câștigul",
    unit: "puncte/oră",
    levelWord: "Prag",
    perHour: "PLN/oră",
    monthLabel: "Luna aceasta",
    scheduleTitle: "Setează programul — orele suplimentare se calculează singure",
    weekdays: ["Lu", "Ma", "Mi", "Jo", "Vi", "Sâ", "Du"],
    overtimeNote: "Tura 18–02, lucrat până la 04 → +2 h suplimentare",
    finalTitle: "Asta e tot. Încearcă",
    finalCta: "Începe gratuit",
  },
};
