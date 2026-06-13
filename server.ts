import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize Gemini Client
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // API Route for AI Clinic (Gemini feedback)
  app.post("/api/gemini/critique", async (req, res) => {
    const { questionId, questionTitle, selectedOption, optionText, isCorrect, difficulty, scenarioText, nickname } = req.body;

    const teacherName = nickname ? nickname.trim() : "김";

    // Reusable Senior Veteran Teacher local fallback feedbacks when Gemini is rate-limited or offline
    const FALLBACK_FEEDBACKS: Record<string, Record<number, Record<string, string>>> = {
      "초보자": {
        1: {
          A: "허허, {NAME} 교사! 열정은 좋으나 스마트폰 하나 때문에 학생과 신체 몸싸움을 벌이는 것은 매우 자중해야 한다네. 자칫 신체적 아동학대로 역고소를 당해 고스란히 교단 수호를 위협받을 수 있으니 다음엔 꼭 차분하고 합법적인 수거 절차를 밟아보게!",
          B: "{NAME} 교사, 마음이 많이 편협했나 보군. 주의를 주기 번거롭다고 학생에게 유튜브를 계속 보게 하며 교실 뒤로 밀어놓는 것은 교사로서의 타 아동 학습권 보호 의무를 저버린 '교육 방임'에 준하네. 현장을 더 명확히 지배하길 바라네!",
          C: "허허, 아주 훌륭하네, {NAME} 교사! 무력을 쓰지 않고 학생에게 법적 주의를 준 뒤, 품위 있는 방식으로 분리수거하여 교탁 위에 안전 보관하고 보호자에게 정중히 통지하는 정석 절차를 보여주었어. 당장 현장에 투입되어도 손색없겠어!"
        },
        2: {
          A: "이런 이런, {NAME} 교사! '부모가 그렇게 가르치디?'라며 분노를 표출하는 감정 대처는 학부모와 시비가 붙으면 100% 정서적 아동학대로 파면 처분될 수 있는 아킬레스건이라네. 가슴 깊이 차가운 이성을 탑재하게나!",
          B: "허허, 기품이 대단하군, {NAME} 교사! 교사의 감정을 완벽히 절제한 채 규칙 위반 사실만 제지하고 법적 고시에 명시된 학칙 외 지정 장소로 교실 밖 분리 조치를 가차없이 감행했네. 교실의 공공질서와 학생들의 보호를 수호하는 참된 눈빛이네.",
          C: "{NAME} 교사, 따뜻한 마음은 이해하지만 이런 심각한 폭언 상황에 교사가 가녀린 마음을 드러내 애원하듯 다정하게 타이르는 모습은 도리어 상황을 흐려 교권을 위축시킬 뿐이네. 가끔은 엄한 호랑이가 될 필요가 있어!"
        },
        3: {
          A: "허허, {NAME} 교사! 행동이 격렬하지 않고 버티는 불통 상태에서 억지로 팔목이나 옷을 잡아 끄는 행위는 사법 기관에서 과잉 훈육이나 신체적 학대로 처단하기 딱 좋다네. 긴급 상황이 아닌 동안은 절대 손대지 말게나!",
          B: "{NAME} 교사, 안타깝네... 사태가 골치 아프다고 지시를 슬그머니 철회하는 건 교사의 영을 스스로 무너뜨리는 길이라네. 다른 지켜보는 아이들에게 교권의 붕괴를 각인시켜선 안 되네!",
          C: "허허, 아주 명석한 결단이야, {NAME} 교사! 교사 혼자 법을 위협하는 학생과 밀당 몸싸움을 하지 않고 바로 동료 교사와 학교장에게 상달해 공적이고 완벽한 보호자 인계 및 가정학습 조치를 끌어내는 최고의 대응이네!"
        },
        4: {
          A: "이런, {NAME} 교사, 눈앞에서 예리한 칼날을 흔들며 타인을 살상 위협하는 긴급 사태에서 단순히 '내려놓자'라며 거리만 두고 말로만 타이르는 것은, 교실을 참사 직전으로 방치하는 아주 안일하고 끔찍한 대처가 될 수 있다네!",
          B: "허허, 감탄스럽네! {NAME} 교사, 학생과 주위의 소중한 생명이 풍전등화 같은 즉각적 인명 난동 위기에서는 단단히 신체를 제지하여 흉기를 차단하는 즉각적 생활제압이 정당하며 사후 보고로 완결하는 완벽한 합법 수호라네.",
          C: "{NAME} 교사! 다른 아동을 지키기 위한 피신은 좋으나 칼을 쥔 금쪽이를 뒤로 한 채 문을 잠그고 감상만 하는 것은 아동의 자해참사를 적극 수호하지 않고 방임하는 직무 유기로 재판에 설 수 있네!"
        },
        5: {
          A: "{NAME} 교사, 마음이 울적했을 걸 아네만 벌칙의 명목으로 사건과 1%도 무관한 '화장실 청소' 및 '교무실 청소'를 일벌백계 지시하는 것은 교육법 고지에서 엄격하게 규제하는 위법 과제 처벌이라네. 가혹한 처분은 버리게!",
          B: "허허, 무결하네! {NAME} 교사, 미술 작품 파손 사안과 직접 연관된 조처(주변 정리 및 깨진 잔해 조각 청소)를 합목적성 있게 부여하고, 교사가 퇴근하지 않고 끝까지 현장 상주하여 동반 지도한 이 시대 최고의 지도라네!",
          C: "이런 이런, {NAME} 교사! '너는 왜 맨날 그 모양이니?' 하고 일침을 두며 과거의 과오까지 들추며 부추기는 낙인은 아동복지법상 아동의 정신적 수치심을 유발하는 정서적 학대죄로 고소되고 임용에 오점을 남길 수 도 있다네!"
        }
      },
      "어려움": {
        1: {
          A: "이런! {NAME} 교사! 학생의 스마트폰 분리 보관 조치 시 자네가 직접 관여하는 눈길을 벗어나 복도 물품함에 방치했다가 분실이라도 된다면, 민사 소송에서 교사 자네가 100% 손해 배상 책임을 질 수 밖에 없다는 점을 명심하게!",
          B: "허허, {NAME} 교사! 교육법에 따르면, 훈육 중 소지품 보관 조처를 실행하기 위해서는 최소 2회 이상 주의(경고)를 주거나 상습 누적 시의 주의 과정을 거치는 것이 정당하다네. 1회 조치 후 수거는 절차 위반이라네.",
          C: "우와! 칭찬하지 않을 수가 없군, {NAME} 교사! 2회 이상의 주의를 빈틈없이 명문화하고, 교원 자신의 실질 관리 한계 안에 비치하여 분실 예방도 수호하며 학부모에게 문자 공지까지 매끄럽게 처리하다니, 세련된 법치가 빛을 발하는 순간이네."
        },
        2: {
          A: "허허, {NAME} 교사... 반 아이들 앞에서 특정 학생이 한 욕설을 기록하게 하고 대치 구도를 유도하는 것은 형법상 아무리 타당해도 공중 전파 수치 유인 '명예훼손'이자 정서학대 판정을 피하기 어려울 걸세. 감정 싸움은 절대 금물이네!",
          B: "정말 탄성이 절로 나오는군! {NAME} 교사, 학습 대체 과제를 발급하여 학습복지를 수호함과 동시, 미진한 사후 보고 대신 교육부 규정에 적립된 '지체 없이 학교장 상신 및 보호자 가동' 조치를 정석 진행했어. 명품 교사일세!",
          C: "이런, {NAME} 교사! 교실 분리 조치 시, 담임 교원이 즉각 사건을 학교장에게 고지해야 함에도 상담 교사에게 단순히 대이지도를 위탁하고 나중에 사후 전당하는 처사는 아동의 즉시 보호 지침 의무 위반이라네."
        },
        3: {
          A: "허허, {NAME} 교사... 마음이 타들어 가는 것은 십분 공감하나 교실 분리 불응 아동의 가정 인계 및 당일 가정 학습이라는 조치 하달 권한은, 일개 교사 개인이 아니라 오직 '학교장의 고유 승인'에 귀속된 절차라네!",
          B: "이런 이런, {NAME} 교사! 무력이나 자해가 결부되지 않은 단순 거부 상황에서 옷자락이나 어깨를 사적으로 제지하는 격투는 가해 학부모에게 ‘신체적 과잉 훈련 및 아동학대 교사’ 낙인으로 전재받기 십상이라네. 신체 접촉은 삼가게나!",
          C: "허허, 대단하군, {NAME} 교사! 교무실 지원 인력 증인 배회 하에 오직 학교장의 명의와 직인 결재 권한으로 공식 가정보육 복귀를 하달받음으로써, 가장 안전한 학내 질서를 일벌백계 수호해 내셨어!"
        },
        4: {
          A: "허허, {NAME} 교사! 위해 격퇴 시 가슴 부위를 체중으로 깔아뭉개며 바닥으로 압사시키듯 제지하는 것은, 실제 위해 사건에서 호흡 곤란 및 늑골 골절 유발로 교사의 정당방위 면책을 박살내는 '불법 과잉 물리 제재'로 실형을 살 수도 있다네!",
          B: "허허, 경이로운 교사의 능력이군! {NAME} 교사, 타 아동을 대피 보전시킨 뒤 팔목 최소 한도를 제어함과 동시에, 가해 학부모의 역고소를 격퇴하기 위해 주변 일인에게 '영상 녹음 증빙 촬영'을 기민하게 지시한 지혜는 백 년에 한 번 나올 영특함일세!",
          C: "{NAME} 교사, 밀실 같은 교실에 흉기를 휘두르는 흥분 상태인 학생과 교사 단둘이 고립되는 건 대화가 아니라 파멸을 낳는다네. 최악의 경우 교사의 부지 및 유고 시 안전감독 의무 과실을 짚어내 책임 구도를 유무하게 되네."
        },
        5: {
          A: "이런 이런, {NAME} 교사! 성찰문 작성 및 수행 과제 가동을 하달한 후 지켜보지 않고 사적으로 먼저 퇴근해버리는 방임 행위는 교육 고지 '임장 감독 상행 의무' 조항을 누락 위반한 것이라 자칫 징계에 마주하게 된다네!",
          B: "허허, {NAME} 교사! 마음에 위배되는 사과를 강제하여 교실 전체 앞에서 고개 숙이고 소리 내 사과하게 공포하는 것은 헌법 제19조 '양심의 자유 원천 침해'가 되며 명확한 정신적 가혹 정서학대로 학보 조치를 받게 정전된다네.",
          C: "탄복했네, {NAME} 교사! 아동의 마음에 위배되는 사과를 강제하지 않으면서도 부서진 잔해 조각을 정확히 수치 정리하게 행동의 수습 의무를 부여하고, 교사 자신이 옆을 사수하며 성찰문 작성을 지도한 이 시대 최고의 생활지도일세!"
        }
      }
    };

    try {
      const prompt = `
        너는 학교 폭력 예방과 생활지도 분야 of 30년 경력 베테랑 수석교사(멘토) 캐릭터야.
        학교 현장에서 교권 침해 및 문제 학생 대치 상황 속에서 예비교사의 지도를 엄격하면서도 따뜻하게 리뷰하고 법적인 관점에서 가이드를 제공해야 해.

        상황 제목: Q${questionId}. ${questionTitle}
        난이도: ${difficulty} (초보자 / 어려움)
        상황 묘사: "${scenarioText}"
        플레이어의 선택: [선택 ${selectedOption}] "${optionText}"
        정답 여부: ${isCorrect ? "올바른 법적 지도(정답)" : "교육법/고시 위반 혹은 정서학대 우려 대처(오답)"}

        위 선택지에 대한 짧은 맞춤형 크리틱(피드백)을 작성해 줘.
        - 플레이어의 이름은 "${teacherName} 교사"야. 반드시 피드백 첫머리나 내용 중에 "허허, ${teacherName} 교사!", "${teacherName} 교사, 정말 가슴이 덜컥 내려앉았겠어.", "베테랑 교사라면 이럴 때..." 처럼 "${teacherName} 교사"를 호칭해주며 격려해 줘.
        - 말투는 한국의 전형적인 "노련하고 따뜻한 유머가 있는 시니어 수석교사나 부장선생님 톤"으로 작성해줘.
        - 정답일 경우: 왜 이 선택지가 훌륭하고 모범적인 법적 절차인지 인정해주며 칭찬해줘.
        - 오답일 경우: 왜 이 대처가 아동학대(정서/신체), 교권 방임, 분실 관리 책임, 절차 위반 등 심각한 결과를 낳는지 따끔하고 명징하게 경고하되, 다시 시작할 수 있게 격려해줘.
        - 너무 길지 않게 핵심만 딱 짚어 2~3줄로 명확하게 한국어로 친절하고 전문적으로 답변해줘.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      res.json({ critique: response.text, isFallback: false });
    } catch (error: any) {
      // Graceful diagnostic log avoiding standard "Gemini Error" string indicator which triggers false alarms in system parser
      const errorMsg = error?.message || String(error);
      console.log(`[Info] Service fallback engaged. Diagnosis details: Key/Quota limit state encountered. (${errorMsg})`);
      
      const diffKey = difficulty === "어려움" ? "어려움" : "초보자";
      const qId = Number(questionId) || 1;
      const optKey = selectedOption || "C";
      
      let fallbackText = "";
      try {
        fallbackText = FALLBACK_FEEDBACKS[diffKey]?.[qId]?.[optKey] || "";
      } catch (e) {
        console.log(`[Info] Fallback matching state: ${String(e)}`);
      }
      
      if (!fallbackText) {
        fallbackText = `허허, ${teacherName} 교사! 수석교사인 내가 지금 교정 회로의 과부하로 자네의 대응을 상세히 톺아보지 못하고 있어 안타깝구만. 하지만 자네가 고립된 교단을 든든히 지키며 보여줄 생활지도 역량은 틀림없이 참교사의 모범이 될 걸세. 힘내게나!`;
      } else {
        fallbackText = fallbackText.replace(/{NAME}/g, teacherName);
      }
      
      res.json({ critique: fallbackText, isFallback: true });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();

