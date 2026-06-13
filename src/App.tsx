import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Heart,
  Star,
  Award,
  AlertTriangle,
  CheckCircle,
  HelpCircle,
  Volume2,
  VolumeX,
  Lightbulb,
  ArrowRight,
  BookOpen,
  RotateCcw,
  Sparkles,
  ArrowLeft,
  Terminal,
  Play,
  Sun,
  Moon
} from "lucide-react";

import { INTRO_IMAGE, SCENARIO_DATA } from "./data";
import { Difficulty, Scenario, Option } from "./types";
import {
  playCorrectSound,
  playWrongSound,
  playHintSound,
  playSirenSound,
  playClickSound,
  playGameOverSound,
  playVictorySound,
  startBgm,
  stopBgm
} from "./utils";

export default function App() {
  // Game states
  const [nickname, setNickname] = useState<string>("김");
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [currentRound, setCurrentRound] = useState<number>(0);
  const [lives, setLives] = useState<number>(3);
  const [hintAvailable, setHintAvailable] = useState<number>(1);
  const [isHintOpened, setIsHintOpened] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [isGameWon, setIsGameWon] = useState<boolean>(false);
  
  // Media Playback Simulation states
  const [isPlayingVideo, setIsPlayingVideo] = useState<boolean>(false);
  const [playedScenarios, setPlayedScenarios] = useState<number[]>([]);
  const [typedText, setTypedText] = useState<string>("");
  const [isVideoFinished, setIsVideoFinished] = useState<boolean>(false);

  // Interaction feedback states
  const [selectedOption, setSelectedOption] = useState<Option | null>(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState<boolean>(false);
  const [aiCritique, setAiCritique] = useState<string>("");
  const [loadingCritique, setLoadingCritique] = useState<boolean>(false);
  const [isFallbackCritique, setIsFallbackCritique] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);

  // Audio preference
  const [isBgmOn, setIsBgmOn] = useState<boolean>(false);
  
  // Theme setting (Light version with yellow decorations)
  const [isLightMode, setIsLightMode] = useState<boolean>(false);

  const typingTimerRef = useRef<any>(null);

  // Current Scenario based on selections
  const scenarios = difficulty ? SCENARIO_DATA[difficulty] : [];
  const currentScenario: Scenario | undefined = scenarios[currentRound];

  // Auto-initiate audio loop after user first gesture
  const toggleBgm = () => {
    playClickSound();
    if (isBgmOn) {
      stopBgm();
      setIsBgmOn(false);
    } else {
      startBgm();
      setIsBgmOn(true);
    }
  };

  // Skip the typing video simulation and jump straight to options
  const skipVideoPlayback = () => {
    playClickSound();
    if (typingTimerRef.current) clearInterval(typingTimerRef.current);
    if (currentScenario) {
      setTypedText(currentScenario.scenarioText);
    }
    setIsVideoFinished(true);
  };

  // Start Simulation Video Playback on Round transition
  const playSituationVideo = (scenario: Scenario) => {
    setIsPlayingVideo(true);
    setIsVideoFinished(false);
    setIsHintOpened(false);
    setSelectedOption(null);

    // Q4 커터칼 위협 상황일 경우 우렁찬 비상 사이렌 동시 발포!
    if (scenario.id === 4) {
      playSirenSound();
    } else {
      playClickSound();
    }

    const txt = scenario.scenarioText;
    // Show first character immediately so it is never blank or missing
    setTypedText(txt.substring(0, 1) || "");

    let i = 1;
    if (typingTimerRef.current) clearInterval(typingTimerRef.current);
    
    typingTimerRef.current = setInterval(() => {
      setTypedText(txt.substring(0, i + 1));
      i++;
      if (i >= txt.length) {
        clearInterval(typingTimerRef.current);
        setIsVideoFinished(true);
      }
    }, 45); // 타닥타닥 흐르는 긴장감 넘치는 타이핑 속도
  };

  // Handle Option selection
  const handleSelectOption = async (option: Option) => {
    if (selectedOption) return; // Prevent double taps during submit
    setSelectedOption(option);
    
    const correct = option.isCorrect;
    
    if (correct) {
      playCorrectSound();
      setScore((prev) => prev + 20);
    } else {
      playWrongSound();
      setLives((prev) => {
        const nextLives = prev - 1;
        if (nextLives <= 0) {
          setTimeout(() => {
            playGameOverSound();
            setIsGameOver(true);
          }, 800);
        }
        return nextLives;
      });
    }

    // Call server-side Gemini API for AI Evaluation Clinic
    setLoadingCritique(true);
    setAiCritique("");
    setIsFallbackCritique(false);
    setShowFeedbackModal(true);

    try {
      const response = await fetch("/api/gemini/critique", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: currentScenario?.id,
          questionTitle: currentScenario?.title,
          selectedOption: option.key,
          optionText: option.text,
          isCorrect: correct,
          difficulty: difficulty === "beginner" ? "초보자" : "어려움",
          scenarioText: currentScenario?.scenarioText,
          nickname: nickname.trim() || "김"
        })
      });
      const data = await response.json();
      setAiCritique(data.critique || "수석교사님께서 훌륭한 격려를 보내셨습니다.");
      setIsFallbackCritique(data.isFallback || false);
    } catch (e) {
      console.error(e);
      setAiCritique("허허, 든든한 예비 교사 동료여! 교사가 되기 위한 여정은 순탄치 않지만, 고시 규범을 명석히 인지한 지금 자네는 올바른 궤도 위에 서있네! 힘내게나.");
      setIsFallbackCritique(true);
    } finally {
      setLoadingCritique(false);
    }
  };

  // Advance to next round or finish
  const handleNextRound = () => {
    playClickSound();
    setShowFeedbackModal(false);
    
    if (currentRound < scenarios.length - 1) {
      const nextRound = currentRound + 1;
      setCurrentRound(nextRound);
    } else {
      // Game Won!
      setTimeout(() => {
        playVictorySound();
        setIsGameWon(true);
      }, 300);
    }
  };

  // Hint activation
  const useHint = () => {
    if (hintAvailable > 0 && !isHintOpened) {
      playHintSound();
      setHintAvailable(0);
      setIsHintOpened(true);
    }
  };

  // Reset/Restart Game
  const restartGame = () => {
    playClickSound();
    setDifficulty(null);
    setCurrentRound(0);
    setLives(3);
    setHintAvailable(1);
    setIsHintOpened(false);
    setIsGameOver(false);
    setIsGameWon(false);
    setSelectedOption(null);
    setShowFeedbackModal(false);
    setIsPlayingVideo(false);
    setTypedText("");
    setScore(0);
  };

  // Initialize first video on difficulty choosing
  const selectMode = (mode: Difficulty) => {
    playClickSound();
    setDifficulty(mode);
    setCurrentRound(0);
  };

  // Trigger typewriter effect when the scenarios/round actually mount and transition finishes
  useEffect(() => {
    if (difficulty && currentScenario) {
      // Delay to let the Framer Motion transition (350ms duration) finish completely
      const timer = setTimeout(() => {
        playSituationVideo(currentScenario);
      }, 400);
      return () => {
        clearTimeout(timer);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentRound, difficulty]);

  // Cleanup timers
  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearInterval(typingTimerRef.current);
    };
  }, []);

  // Synchronize document body background with light (yellow) mode
  useEffect(() => {
    if (isLightMode) {
      document.body.style.backgroundColor = "#fef08a"; // Beautiful bright yellow-200 base
    } else {
      document.body.style.backgroundColor = "#1a1a2e"; // Immersive default dark theme background
    }
  }, [isLightMode]);

  return (
    <div className={`min-h-screen transition-colors duration-300 flex flex-col font-sans selection:bg-vibrant-pink selection:text-white overflow-x-hidden relative ${
      isLightMode
        ? "bg-gradient-to-br from-yellow-200 via-yellow-100 to-amber-200 text-slate-900"
        : "bg-gradient-to-br from-vibrant-bg via-vibrant-bg to-vibrant-card text-white"
    }`}>
      {/* Background Yellow Decoration Elements */}
      {isLightMode && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          <div className="absolute top-1/4 left-10 w-72 h-72 bg-yellow-300/25 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 right-10 w-96 h-96 bg-amber-300/15 rounded-full blur-3xl animate-pulse" />
          <div className="absolute -top-10 right-20 w-48 h-48 bg-yellow-400/10 rounded-full blur-2xl" />
          
          {/* Sunny Sparks and Stars */}
          <div className="absolute top-24 right-16 md:right-40 text-amber-500/20 text-4xl font-mono select-none">✦</div>
          <div className="absolute bottom-56 left-12 md:left-32 text-amber-600/15 text-5xl font-mono select-none">✦</div>
          <div className="absolute top-1/2 left-20 text-yellow-500/20 text-3xl font-mono select-none">★</div>
          <div className="absolute top-16 left-1/3 text-yellow-500/15 text-3xl font-mono select-none">★</div>
        </div>
      )}

      {/* Top Header */}
      <header className={`border-b-4 transition-all duration-300 sticky top-0 z-50 px-4 py-3 shadow-lg backdrop-blur-md ${
        isLightMode
          ? "border-amber-400 bg-yellow-400/90 text-slate-900"
          : "border-vibrant-pink bg-vibrant-blue/80 text-white"
      }`}>
        <div className="max-w-5xl mx-auto flex items-center justify-between relative z-10">
          <div className="flex items-center space-x-2.5 cursor-pointer" onClick={restartGame}>
            <div className={`p-2 rounded-xl text-vibrant-bg shadow-md bg-gradient-to-tr ${isLightMode ? "from-amber-650 to-amber-500 text-slate-950" : "from-vibrant-pink to-vibrant-yellow"}`}>
              <BookOpen className="w-5 h-5 font-bold" />
            </div>
            <div>
              <h1 className={`font-extrabold text-sm tracking-tight leading-none transition-colors ${isLightMode ? "text-slate-950" : "text-white"}`}>
                예비교사 생활지도 시뮬레이터
              </h1>
              <span className={`text-[10px] font-mono font-bold tracking-wider transition-colors ${
                isLightMode ? "text-amber-900" : "text-vibrant-yellow"
              }`}>
                COMMUNITY EDUCATION SYSTEM v1.3
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Bright Mode Toggle Button */}
            <button
              onClick={() => {
                playClickSound();
                setIsLightMode(!isLightMode);
              }}
              className={`p-2 rounded-lg transition-all border-2 flex items-center space-x-1.5 text-xs font-bold shadow-md cursor-pointer ${
                isLightMode
                  ? "bg-amber-100/90 text-amber-900 border-amber-500/65 hover:bg-amber-200"
                  : "bg-vibrant-blue text-vibrant-yellow border-vibrant-card hover:bg-vibrant-blue/80"
              }`}
              title={isLightMode ? "어두운 화면(기본)으로 전환" : "밝은 화면(노란색)으로 전환"}
            >
              {isLightMode ? <Moon className="w-3.5 h-3.5 text-amber-700" /> : <Sun className="w-3.5 h-3.5 text-vibrant-yellow fill-vibrant-yellow" />}
              <span className="hidden sm:inline font-bold">{isLightMode ? "다크 모드" : "라이트 모드"}</span>
            </button>

            <button
              onClick={toggleBgm}
              className={`p-2 rounded-lg transition-all border-2 flex items-center space-x-1.5 text-xs font-bold shadow-md cursor-pointer ${
                isBgmOn
                  ? "bg-vibrant-pink text-white border-vibrant-pink-dark"
                  : isLightMode
                  ? "bg-amber-50 text-amber-950 border-amber-300 hover:bg-amber-100"
                  : "bg-vibrant-blue text-slate-300 border-vibrant-card hover:bg-vibrant-blue/80"
              }`}
            >
              {isBgmOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline font-mono">BGM {isBgmOn ? "On" : "Off"}</span>
            </button>
            <button
              onClick={restartGame}
              className={`p-1.5 transition-colors cursor-pointer ${
                isLightMode ? "text-amber-900 hover:text-amber-700" : "text-slate-300 hover:text-vibrant-pink"
              }`}
              title="처음으로"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 flex flex-col justify-center items-center">
        <AnimatePresence mode="wait">
          
          {/* 1. START INTRO SCREEN */}
          {!difficulty && !isGameOver && !isGameWon && (
            <motion.div
              key="intro"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4 }}
              className={`w-full max-w-2xl rounded-3xl border-4 p-6 sm:p-8 backdrop-blur transition-all relative z-10 ${
                isLightMode
                  ? "bg-white/95 border-amber-400 shadow-[0_15px_35px_rgba(234,179,8,0.25)] text-slate-800"
                  : "bg-vibrant-card/75 border-vibrant-blue shadow-[0_0_30px_rgba(233,69,96,0.35)] text-white"
              }`}
              id="intro-card"
            >
              <div className={`relative rounded-2xl overflow-hidden mb-6 aspect-video border-4 shadow-2xl transition-all ${
                isLightMode ? "border-amber-400" : "border-vibrant-blue"
              }`}>
                <img
                  src={INTRO_IMAGE}
                  alt="예비교사 생활지도 시뮬레이터 인트로"
                  className="w-full h-full object-cover scale-102 hover:scale-105 transition-transform duration-700"
                  referrerPolicy="no-referrer"
                />
                <div className={`absolute inset-0 bg-gradient-to-t via-transparent to-transparent flex flex-col justify-end p-5 ${
                  isLightMode ? "from-amber-100/90" : "from-vibrant-bg/95"
                }`}>
                  <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded w-max mb-1 transition-colors ${
                    isLightMode ? "bg-amber-500 text-white" : "bg-vibrant-pink text-white"
                  }`}>
                    신임 교사 상황극 훈련
                  </span>
                  <p className={`text-xs font-bold transition-colors ${isLightMode ? "text-slate-800" : "text-slate-200"}`}>
                    교육부 생활지도 고시 개정안을 완벽 수록한 사실적 실무 고증 시뮬레이션
                  </p>
                </div>
              </div>

              <div className="text-center space-y-4 mb-6">
                <h2 className={`text-2xl sm:text-3xl font-extrabold tracking-tight transition-all ${
                  isLightMode 
                    ? "text-transparent bg-clip-text bg-gradient-to-r from-amber-600 via-amber-700 to-rose-600" 
                    : "text-transparent bg-clip-text bg-gradient-to-r from-white via-vibrant-yellow to-vibrant-pink"
                }`}>
                  교단을 수호할 준비가 되었는가?
                </h2>
                <p className={`text-sm leading-relaxed max-w-md mx-auto font-medium transition-colors ${
                  isLightMode ? "text-slate-700" : "text-slate-300"
                }`}>
                  수업 중 스마트폰 도용부터 흉기 위협 사태까지, 시시각각 찾아오는 금쪽이들의 반항 상황을 돌파하십시오. 당신의 대처는 법률에 합당한가요?
                </p>
              </div>

              {/* Nickname Input Section */}
              <div className={`rounded-2xl p-4 mb-6 text-left border-2 transition-all ${
                isLightMode
                  ? "bg-amber-100/40 border-amber-300"
                  : "bg-vibrant-blue/30 border-vibrant-blue/80"
              }`}>
                <label className={`text-[11px] font-black tracking-wider uppercase block mb-1.5 transition-colors ${
                  isLightMode ? "text-amber-800" : "text-vibrant-yellow"
                }`}>
                  📋 교사 임용 이름 (닉네임) 설정
                </label>
                <div className="flex items-center space-x-3">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value.substring(0, 8))}
                      placeholder="자신의 성 또는 이름을 입력하세요 (예: 김, 한비)"
                      className={`w-full text-sm font-bold rounded-xl py-2.5 px-4 focus:outline-none transition-all border-2 ${
                        isLightMode
                          ? "bg-white border-amber-255 text-slate-900 placeholder:text-slate-400 focus:border-amber-500"
                          : "bg-vibrant-bg border-vibrant-card text-white placeholder:text-white/30 focus:border-vibrant-pink"
                      }`}
                    />
                  </div>
                  <div className={`shrink-0 font-extrabold text-sm px-4 py-2.5 rounded-xl border-2 flex items-center justify-center shadow-md transition-all ${
                    isLightMode
                      ? "text-amber-950 bg-amber-400 border-amber-500"
                      : "text-vibrant-bg bg-vibrant-yellow border-vibrant-yellow"
                  }`}>
                    {nickname.trim() || "김"} 교사
                  </div>
                </div>
                <p className={`text-[10px] mt-2 font-medium transition-colors ${
                  isLightMode ? "text-slate-600" : "text-slate-300"
                }`}>
                  * 닉네임을 설정하면 모든 시나리오 결과와 AI 멘토의 실시간 피드백에서 자신의 이름으로 맞춤형 진단이 제공됩니다.
                </p>
              </div>

              {/* Difficulty Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  onClick={() => selectMode("beginner")}
                  className={`group relative border-2 p-5 rounded-2xl text-left transition-all focus:outline-none cursor-pointer ${
                    isLightMode
                      ? "bg-amber-100/30 hover:bg-amber-100/80 hover:border-amber-500 border-amber-200 hover:shadow-[0_4px_15px_rgba(217,119,6,0.15)]"
                      : "bg-vibrant-blue/50 hover:bg-vibrant-blue hover:border-vibrant-yellow border-vibrant-card hover:shadow-[0_0_15px_rgba(249,237,105,0.2)]"
                  }`}
                  id="mode-beginner"
                >
                  <div className={`absolute top-4 right-4 text-[10px] px-2 py-0.5 rounded font-bold transition-all ${
                    isLightMode ? "bg-amber-500/20 text-amber-700" : "bg-vibrant-yellow/20 text-vibrant-yellow"
                  }`}>
                    추천
                  </div>
                  <h3 className={`font-extrabold text-base flex items-center space-x-1.5 transition-colors ${
                    isLightMode ? "text-slate-900 group-hover:text-amber-700" : "text-white group-hover:text-vibrant-yellow"
                  }`}>
                    <span>초보자 난이도</span>
                  </h3>
                  <p className={`text-xs mt-1.5 leading-relaxed transition-colors ${
                    isLightMode ? "text-slate-700" : "text-slate-300"
                  }`}>
                    단순하고 명확한 교실 교육법 기본 고시 규칙을 적용해 봅니다. 생활지도가 낯선 전직급 교사에게 합당합니다.
                  </p>
                </button>

                <button
                  onClick={() => selectMode("hard")}
                  className={`group relative border-2 p-5 rounded-2xl text-left transition-all focus:outline-none cursor-pointer ${
                    isLightMode
                      ? "bg-rose-50/40 hover:bg-rose-50/90 hover:border-rose-400 border-rose-200 hover:shadow-[0_4px_15px_rgba(225,29,72,0.12)]"
                      : "bg-vibrant-purple/40 hover:bg-vibrant-purple hover:border-vibrant-pink border-vibrant-purple-dark hover:shadow-[0_0_15px_rgba(233,69,96,0.2)]"
                  }`}
                  id="mode-hard"
                >
                  <div className={`absolute top-4 right-4 text-[10px] px-2 py-0.5 rounded font-bold transition-all ${
                    isLightMode ? "bg-rose-100 text-rose-700" : "bg-vibrant-pink/20 text-vibrant-pink"
                  }`}>
                    심화 해설
                  </div>
                  <h3 className={`font-extrabold text-base flex items-center space-x-1.5 transition-colors ${
                    isLightMode ? "text-slate-900 group-hover:text-rose-600" : "text-white group-hover:text-vibrant-pink"
                  }`}>
                    <span>어려움 난이도</span>
                  </h3>
                  <p className={`text-xs mt-1.5 leading-relaxed transition-colors ${
                    isLightMode ? "text-slate-700" : "text-slate-300"
                  }`}>
                    교무 고시 시행령의 세부 요건과 절차적 함정, 임장 지도 의무 저촉 등 세밀하고 무거운 실제 판례 함정이 전개됩니다.
                  </p>
                </button>
              </div>
            </motion.div>
          )}

          {/* 2. LIVE GAMEPLAY CONTAINER */}
          {difficulty && currentScenario && !isGameOver && !isGameWon && (
            <motion.div
              key={`round-${currentRound}`}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.35 }}
              className="w-full max-w-3xl space-y-5"
            >
              {/* Gameplay Header Status bar */}
              <div className={`rounded-2xl border-2 p-4 flex flex-wrap items-center justify-between gap-4 transition-all relative z-10 ${
                isLightMode
                  ? "bg-white/95 border-amber-400 shadow-[0_8px_25px_rgba(217,119,6,0.15)] text-slate-950"
                  : "bg-vibrant-blue/90 border-vibrant-pink shadow-[0_0_20px_rgba(233,69,96,0.2)] text-white"
              }`}>
                <div className="flex items-center space-x-3">
                  <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-lg border transition-all ${
                    isLightMode
                      ? "bg-amber-100 border-amber-300 text-amber-900"
                      : "bg-vibrant-bg border-vibrant-card text-vibrant-yellow"
                  }`}>
                    라운드 {currentRound + 1} / {scenarios.length}
                  </span>
                  <h3 className={`font-extrabold text-sm transition-colors ${isLightMode ? "text-slate-900" : "text-white"}`}>
                    {difficulty === "beginner" ? "🔰 초보자" : "🔥 어려움"} : {currentScenario.title}
                  </h3>
                </div>

                {/* Status elements */}
                <div className="flex items-center space-x-5">
                  {/* Hearts / Lives */}
                  <div className={`flex items-center space-x-1.5 border px-3 py-1 rounded-full transition-all ${
                    isLightMode
                      ? "bg-amber-100/50 border-amber-300"
                      : "bg-vibrant-bg/60 border-vibrant-pink/30"
                  }`}>
                    <span className={`text-[10px] font-mono font-bold uppercase leading-none transition-colors ${
                      isLightMode ? "text-amber-800" : "text-vibrant-pink"
                    }`}>
                      LIVES
                    </span>
                    <div className="flex space-x-0.5">
                      {[1, 2, 3].map((val) => (
                        <Heart
                          key={val}
                          className={`w-4 h-4 transition-all ${
                            val <= lives
                              ? "text-vibrant-pink fill-vibrant-pink drop-shadow-[0_0_6px_rgba(233,69,96,0.8)]"
                              : isLightMode
                              ? "text-amber-200"
                              : "text-slate-700"
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Hint indicator */}
                  <button
                    onClick={useHint}
                    disabled={hintAvailable === 0 || isHintOpened}
                    className={`flex items-center space-x-1.5 px-3 py-1 rounded-full transition-all text-xs font-bold border-2 ${
                      hintAvailable > 0 && !isHintOpened
                        ? isLightMode
                          ? "bg-amber-500 text-white border-amber-500 hover:bg-amber-600 cursor-pointer animate-bounce shadow-md"
                          : "bg-vibrant-yellow text-vibrant-bg border-vibrant-yellow hover:bg-vibrant-yellow/90 cursor-pointer animate-bounce shadow-md"
                        : isLightMode
                        ? "bg-slate-100 text-slate-405 border-slate-205 cursor-not-allowed"
                        : "bg-vibrant-blue/50 text-slate-500 border-vibrant-card cursor-not-allowed"
                    }`}
                    title="선배의 생활지도 다이어리 힌트"
                  >
                    <Lightbulb className={`w-3.5 h-3.5 ${hintAvailable > 0 ? (isLightMode ? "text-white fill-white" : "fill-vibrant-bg") : ""}`} />
                    <span>HINT ({hintAvailable})</span>
                  </button>
                </div>
              </div>

              {/* 3. SIMULATED VIDEO/AUDIO SCENARIO PLAYBACK SCREEN */}
              <div className={`rounded-3xl border-8 overflow-hidden relative shadow-[0_0_30px_rgba(233,69,96,0.35)] transition-all bg-slate-950 ${
                isLightMode ? "border-amber-400" : "border-vibrant-blue"
              }`}>
                {/* CCTV Indicator */}
                <div className={`absolute top-4 left-4 z-40 backdrop-blur border-2 text-[11px] px-2.5 py-1 rounded-full flex items-center space-x-1.5 font-mono shadow-md ${
                  isLightMode ? "bg-amber-50/95 border-amber-500 text-amber-950" : "bg-vibrant-blue/95 border-vibrant-pink text-white"
                }`}>
                  <span className={`w-2.5 h-2.5 rounded-full ${isVideoFinished ? 'bg-emerald-500' : 'bg-vibrant-pink animate-ping'}`} />
                  <span className={`font-extrabold uppercase ${isLightMode ? "text-amber-950" : "text-white"}`}>CAM_CLASSROOM_0{currentScenario.id}</span>
                  {!isVideoFinished && (
                    <span className="text-[9px] text-vibrant-pink font-extrabold uppercase tracking-wider">
                      PLAYING
                    </span>
                  )}
                </div>

                {/* Kinetic Panorama Ken-burns effect image box */}
                <div className={`relative aspect-video w-full overflow-hidden ${currentScenario.id === 4 && !isVideoFinished ? "animate-[shake_0.4s_infinite]" : ""}`}>
                  <img
                    src={currentScenario.image}
                    alt={currentScenario.title}
                    className={`w-full h-full object-cover transition-transform duration-[10000ms] ease-out ${
                      isPlayingVideo && !isVideoFinished ? "scale-115 translate-y-2 translate-x-1" : "scale-100"
                    }`}
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent pointer-events-none" />
                  
                  {/* Subtle Red Warning Overlay for Q4 Threat */}
                  {currentScenario.id === 4 && (
                    <div className="absolute inset-0 bg-vibrant-pink/15 pointer-events-none mix-blend-color-burn animate-pulse" />
                  )}
                </div>

                {/* Subtitle / Sub-narration board (Vibrant layout) */}
                <div className="bg-white p-5 min-h-[110px] flex flex-col justify-between border-l-[12px] border-vibrant-yellow text-vibrant-bg relative z-10">
                  <div className="space-y-1.5">
                    <span className="text-[10px] uppercase tracking-wider font-mono text-vibrant-pink font-extrabold block">
                      CRITICAL DECISION (교실 상황 지문)
                    </span>
                    <p className="text-vibrant-bg text-base leading-relaxed font-black whitespace-pre-line">
                      {typedText}
                      {!isVideoFinished && <span className="inline-block w-1.5 h-4 bg-vibrant-pink ml-0.5 animate-pulse" />}
                    </p>
                  </div>

                  {!isVideoFinished ? (
                    <div className="flex justify-end mt-3">
                      <button
                        onClick={skipVideoPlayback}
                        className={`text-xs px-3.5 py-1.5 rounded-lg border-2 flex items-center space-x-1 transition-all shadow-sm font-bold cursor-pointer ${
                          isLightMode 
                            ? "bg-amber-500 hover:bg-amber-600 text-white border-amber-600" 
                            : "bg-vibrant-blue hover:bg-vibrant-blue/90 text-white border-vibrant-card"
                        }`}
                      >
                        <span>시뮬레이션 스킵</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="text-[10px] text-vibrant-pink font-mono mt-3 text-right flex items-center justify-end space-x-1 font-bold">
                      <CheckCircle className="w-3 h-3 text-vibrant-pink" />
                      <span>재생 완료 - 아래 한 가지 대처를 선택해 주십시오.</span>
                    </div>
                  )}
                </div>
              </div>

              {/* 4. EXTENDED HINT PANE */}
              <AnimatePresence>
                {isHintOpened && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className={`border-4 rounded-2xl p-4 flex items-start space-x-3.5 shadow-md transition-all ${
                      isLightMode
                        ? "bg-amber-100/90 text-slate-900 border-amber-300"
                        : "bg-vibrant-yellow text-vibrant-bg border-vibrant-yellow/90"
                    }`}>
                      <div className={`p-2 rounded-xl mt-0.5 shrink-0 shadow-inner ${
                        isLightMode ? "bg-amber-500 text-white" : "bg-vibrant-bg text-vibrant-yellow"
                      }`}>
                        <Sparkles className="w-4 h-4 animate-bounce" />
                      </div>
                      <div className="space-y-1">
                        <span className={`text-xs font-black font-mono flex items-center space-x-1.5 ${
                          isLightMode ? "text-amber-900" : "text-vibrant-pink"
                        }`}>
                          <span>📋 선배 교사의 생활지도 수첩 힌트</span>
                        </span>
                        <p className={`text-xs leading-relaxed font-black whitespace-pre-line ${isLightMode ? "text-slate-800" : "text-vibrant-bg"}`}>
                          {currentScenario.hint}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* 5. MULTIPLE OPTIONS BLOCK (Revealed only after video playback completes) */}
              <AnimatePresence>
                {isVideoFinished && (
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-3"
                  >
                    <span className={`text-[10px] font-mono font-black tracking-wider uppercase block px-1 transition-colors ${
                      isLightMode ? "text-amber-800" : "text-vibrant-pink"
                    }`}>
                      교사 대처 방침 (아래 방안 중 하나를 신중히 선택해 주십시오)
                    </span>
                    <div className="space-y-3">
                      {currentScenario.options.map((option) => {
                        const isSelected = selectedOption !== null;
                        const isCurrentChoice = selectedOption?.key === option.key;

                        // Default background styles based on option letter
                        let baseBtnStyle = "";
                        if (isLightMode) {
                          if (option.key === "A") baseBtnStyle = "bg-[#fffbeb]/95 border-2 border-amber-300 text-slate-900 hover:bg-[#fef3c7] hover:border-amber-405 hover:scale-[1.015]";
                          if (option.key === "B") baseBtnStyle = "bg-[#fff5f5]/95 border-2 border-rose-250 text-slate-900 hover:bg-[#fff0f0] hover:border-rose-450 hover:scale-[1.015]";
                          if (option.key === "C") baseBtnStyle = "bg-[#fefdf0]/95 border-2 border-yellow-300 text-slate-900 hover:bg-[#fef9c3] hover:border-yellow-450 hover:scale-[1.015]";
                        } else {
                          baseBtnStyle = "bg-vibrant-blue border-vibrant-card text-white/90 hover:scale-[1.015]";
                          if (option.key === "A") baseBtnStyle = "bg-vibrant-blue/80 border-2 border-vibrant-blue text-white hover:bg-vibrant-blue hover:border-vibrant-yellow hover:scale-[1.015]";
                          if (option.key === "B") baseBtnStyle = "bg-vibrant-pink/80 border-2 border-vibrant-pink-dark text-white hover:bg-vibrant-pink hover:border-vibrant-yellow hover:scale-[1.015]";
                          if (option.key === "C") baseBtnStyle = "bg-vibrant-purple/80 border-2 border-vibrant-purple-dark text-white hover:bg-vibrant-purple hover:border-vibrant-yellow hover:scale-[1.015]";
                        }

                        // Class calculation based on state
                        let buttonClass = "";
                        if (!isSelected) {
                          buttonClass = `${baseBtnStyle} group hover:shadow-[0_4px_15px_rgba(217,119,6,0.15)] cursor-pointer`;
                        } else if (isCurrentChoice) {
                          if (isLightMode) {
                            buttonClass = option.isCorrect
                              ? "bg-emerald-50 border-4 border-emerald-500 text-emerald-950 shadow-[0_4px_20px_rgba(16,185,129,0.2)]"
                              : "bg-rose-50 border-4 border-red-500 text-rose-950 shadow-[0_4px_20px_rgba(239,68,68,0.2)]";
                          } else {
                            buttonClass = option.isCorrect 
                              ? "bg-emerald-950/80 border-4 border-emerald-400 text-emerald-100 shadow-[0_0_20px_rgba(16,185,129,0.3)]" 
                              : "bg-rose-950/80 border-4 border-vibrant-pink text-rose-100 shadow-[0_0_20px_rgba(233,69,96,0.3)]";
                          }
                        } else {
                          buttonClass = isLightMode
                            ? "bg-slate-100/40 border-2 border-slate-205 opacity-30 text-slate-400 cursor-not-allowed"
                            : "bg-vibrant-bg/40 border-2 border-vibrant-card opacity-35 text-slate-400 cursor-not-allowed";
                        }

                        // Key badge classes
                        let keyBadgeClass = "";
                        if (!isSelected) {
                          if (isLightMode) {
                            keyBadgeClass = "border-2 border-amber-300 bg-white text-amber-800 group-hover:border-amber-500 group-hover:bg-amber-500 group-hover:text-white";
                          } else {
                            keyBadgeClass = "border-2 border-slate-700 bg-vibrant-bg text-vibrant-yellow group-hover:border-vibrant-yellow group-hover:bg-vibrant-yellow group-hover:text-vibrant-bg";
                          }
                        } else if (isCurrentChoice) {
                          keyBadgeClass = option.isCorrect 
                            ? isLightMode 
                              ? "bg-emerald-500 border-white text-white font-extrabold"
                              : "bg-emerald-400 border-white text-vibrant-bg font-extrabold" 
                            : isLightMode
                              ? "bg-red-500 border-white text-white font-extrabold"
                              : "bg-vibrant-pink border-white text-white font-extrabold";
                        } else {
                          keyBadgeClass = isLightMode
                            ? "border-slate-200 bg-slate-100/20 text-slate-400"
                            : "border-slate-800 bg-vibrant-bg/20 text-slate-500";
                        }

                        return (
                          <button
                            key={option.key}
                            onClick={() => handleSelectOption(option)}
                            disabled={selectedOption !== null}
                            className={`w-full text-left p-4 rounded-2xl border transition-all flex items-start space-x-3.5 focus:outline-none ${buttonClass}`}
                          >
                            <span className={`font-mono text-sm font-black w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border transition-all ${keyBadgeClass}`}>
                              {option.key}
                            </span>
                            <span className="text-sm font-extrabold leading-relaxed">
                              {option.text}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {/* 6. SYSTEM STAGES: GAME OVER PAGE */}
          {isGameOver && (
            <motion.div
              key="gameover"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className={`w-full max-w-lg rounded-3xl p-6 sm:p-8 text-center space-y-6 relative overflow-hidden transition-all border-4 ${
                isLightMode 
                  ? "bg-white/95 border-amber-400 shadow-[0_15px_35px_rgba(234,179,8,0.25)] text-slate-800"
                  : "bg-vibrant-card border-vibrant-pink shadow-[0_0_30px_rgba(233,69,96,0.5)] text-white"
              }`}
            >
              <div className={`absolute top-0 inset-x-0 h-2 ${isLightMode ? "bg-amber-455" : "bg-vibrant-pink"}`} />
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto shadow-inner border-2 ${
                isLightMode ? "bg-amber-100 border-amber-300 text-amber-700" : "bg-vibrant-pink/15 border-vibrant-pink/30 text-vibrant-pink"
              }`}>
                <AlertTriangle className="w-8 h-8" />
              </div>

              <div className="space-y-4">
                <h2 className={`text-2xl font-black tracking-tight uppercase ${isLightMode ? "text-amber-800" : "text-vibrant-pink"}`}>
                  지도력 보강교육 처분
                </h2>
                <p className={`text-xs font-mono font-bold uppercase tracking-widest ${isLightMode ? "text-amber-900" : "text-vibrant-yellow"}`}>
                  LIVES DEPLETED. CLASSROOM CONTROL FAILED.
                </p>
              </div>

              <p className={`text-sm leading-relaxed px-2 font-medium ${isLightMode ? "text-slate-700" : "text-slate-200"}`}>
                교권의 붕괴나 가혹한 신체 제압, 혹은 정서 법률 위반으로 학부모 역고소와 시빗거리에 휘말렸습니다. 임용전 학교생활 고시 지침을 정독하여 대응력을 기르십시오.
              </p>

              <div className={`rounded-2xl p-4 text-left border-2 ${
                isLightMode ? "bg-amber-50 border-amber-200" : "bg-vibrant-bg/75 border-vibrant-blue"
              }`}>
                <h4 className={`text-xs font-bold mb-2 font-mono flex items-center space-x-1.5 ${isLightMode ? "text-amber-900" : "text-vibrant-yellow"}`}>
                  <Terminal className="w-3.5 h-3.5" />
                  <span>수석교사 최종 종합 평가 조언:</span>
                </h4>
                <p className={`text-[12px] leading-relaxed font-semibold ${isLightMode ? "text-slate-700" : "text-slate-300"}`}>
                  "온정도 좋으나 사적 제재는 위법이오, 기세 좋은 제압은 무력 남용 아동학대인 것을 꼭 숙지하게나! 교육 절차에 서려 있는 정갈함을 다시 연습해 보게."
                </p>
              </div>

              <button
                onClick={restartGame}
                className={`w-full font-bold text-sm py-3.5 px-6 rounded-2xl shadow-lg border-2 hover:scale-[1.01] transition-all duration-200 flex items-center justify-center space-x-2 cursor-pointer ${
                  isLightMode
                    ? "bg-gradient-to-tr from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white border-amber-600"
                    : "bg-gradient-to-tr from-vibrant-pink to-vibrant-pink-dark hover:from-vibrant-pink-hover hover:to-vibrant-pink text-white border-vibrant-pink-dark"
                }`}
              >
                <RotateCcw className="w-4 h-4" />
                <span>처음부터 재도전하기</span>
              </button>
            </motion.div>
          )}

          {/* 7. SYSTEM STAGES: GAME VICTORY PAGE */}
          {isGameWon && (
            <motion.div
              key="victory"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className={`w-full max-w-xl rounded-3xl p-6 sm:p-8 text-center space-y-6 relative overflow-hidden border-4 ${
                isLightMode
                  ? "bg-white/95 border-amber-400 shadow-[0_15px_35px_rgba(234,179,8,0.25)] text-slate-800"
                  : "bg-vibrant-card border-vibrant-yellow rounded-3xl p-6 sm:p-8 text-center space-y-6 shadow-[0_0_35px_rgba(249,237,105,0.3)] text-white"
              }`}
              id="victory-card"
            >
              <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-vibrant-yellow to-vibrant-pink" />
              
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto shadow-xl border-2 ${
                isLightMode ? "bg-amber-100 border-amber-300 text-amber-700 animate-bounce" : "bg-vibrant-purple/20 border-vibrant-yellow/40 text-vibrant-yellow animate-bounce"
              }`}>
                <Award className="w-8 h-8" />
              </div>

              <div className="space-y-1.5">
                <span className={`text-[11px] font-mono font-extrabold tracking-widest uppercase ${isLightMode ? "text-amber-750" : "text-vibrant-yellow"}`}>
                  CERTIFICATE OF COMPLETION
                </span>
                <h2 className={`text-3xl font-black tracking-tight uppercase ${
                  isLightMode 
                    ? "text-transparent bg-clip-text bg-gradient-to-r from-slate-900 via-amber-700 to-amber-950" 
                    : "text-transparent bg-clip-text bg-gradient-to-r from-white via-vibrant-yellow to-white"
                }`}>
                  생활지도 마스터 교사 서임
                </h2>
                <div className={`flex items-center justify-center space-x-1 justify-self-center border-2 text-xs px-3.5 py-1.5 rounded-full font-mono font-bold shadow-md ${
                  isLightMode ? "bg-amber-100 border-amber-300 text-amber-955" : "bg-vibrant-bg border-vibrant-purple text-vibrant-yellow"
                }`}>
                  <Star className="w-3.5 h-3.5 fill-current animate-spin" />
                  <span>최종 점수: {score}점 / 100점</span>
                </div>
              </div>

              <p className={`text-sm leading-relaxed px-4 font-medium ${isLightMode ? "text-slate-700" : "text-slate-200"}`}>
                교사로서 맞닥뜨릴 스마트폰 전용 무단 행위부터, 가장 수습 곤란한 흉기 위협 범죄 소양까지 법적인 한치 오차도 없이 올바르게 대처하셨습니다! 당신은 위풍당당하고 올바른 교단을 이끌어 갈 등대이십니다.
              </p>

              <div className={`rounded-2xl p-4 text-left space-y-2 border-2 ${
                isLightMode ? "bg-amber-50 border-amber-200" : "bg-vibrant-bg/70 border-vibrant-blue"
              }`}>
                <h4 className={`text-xs font-bold font-mono pb-1 border-b ${isLightMode ? "text-amber-800 border-amber-200" : "text-vibrant-pink border-vibrant-blue"}`}>
                  🏆 연수 지도 평가 수석 멘토 총평
                </h4>
                <p className={`text-[12px] leading-relaxed font-semibold ${isLightMode ? "text-slate-700" : "text-slate-300"}`}>
                  "허허, 감탄스럽네! 사건의 절차적 정당성을 모면하지 않고 임장 지도하는 {nickname.trim() || "김"} 교사 같은 인재가 계시기에, 대한민국 교육 환경의 내일은 실로 찬란한 햇빛이 가득하리라 단언하겠네. 현장에서 뵈세!"
                </p>
              </div>

              <div className="pt-2">
                <button
                  onClick={restartGame}
                  className={`w-full font-bold text-sm py-3.5 px-6 rounded-2xl shadow-lg border-2 hover:scale-[1.01] transition-transform duration-200 flex items-center justify-center space-x-2 cursor-pointer ${
                    isLightMode
                      ? "bg-gradient-to-tr from-amber-550 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white border-amber-550"
                      : "bg-gradient-to-tr from-vibrant-yellow to-vibrant-pink hover:to-vibrant-pink-hover text-vibrant-bg border-vibrant-yellow/40"
                  }`}
                >
                  <RotateCcw className={`w-4 h-4 ${isLightMode ? "text-white" : "text-vibrant-bg"}`} />
                  <span className={`font-extrabold ${isLightMode ? "text-white" : "text-vibrant-bg"}`}>다시 도전하기</span>
                </button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* 8. CLINIC FEEDBACK MODAL (AI CRITIQUE & CORE STATUTES RESOLUTION) */}
      <AnimatePresence>
        {showFeedbackModal && currentScenario && selectedOption && (
          <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className={`border-4 rounded-3xl w-full max-w-xl p-5 sm:p-6 overflow-hidden max-h-[90vh] flex flex-col justify-between relative transition-all duration-300 ${
                isLightMode 
                  ? "bg-white border-amber-400 text-slate-900 shadow-[0_15px_35px_rgba(234,179,8,0.25)]"
                  : "bg-vibrant-card border-vibrant-pink text-white shadow-[0_0_40px_rgba(233,69,96,0.5)]"
              }`}
            >
              <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-vibrant-yellow to-vibrant-pink" />
              
              {/* Modal Body Scroll Container */}
              <div className="overflow-y-auto space-y-5 flex-1 pr-1.5 scrollbar-thin scrollbar-thumb-vibrant-blue">
                {/* Result Title & Banner */}
                <div className={`flex items-center justify-between border-b pb-3 ${isLightMode ? "border-amber-100" : "border-vibrant-blue/60"}`}>
                  <div className="flex items-center space-x-2.5">
                    <span className="text-3xl">{currentScenario.emoji}</span>
                    <div>
                      <h4 className={`text-xs font-mono font-bold leading-none ${isLightMode ? "text-amber-800" : "text-vibrant-yellow"}`}>
                        상황 대처 판정 결과
                      </h4>
                      <h3 className={`font-extrabold text-base mt-1 leading-tight ${isLightMode ? "text-slate-950" : "text-white"}`}>
                        {currentScenario.title}
                      </h3>
                    </div>
                  </div>

                  <span className={`text-xs font-bold font-mono px-3 py-1 rounded-full border-2 shadow-sm ${
                    selectedOption.isCorrect
                      ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30 animate-pulse"
                      : isLightMode 
                      ? "bg-rose-100 text-rose-600 border-rose-300"
                      : "bg-vibrant-pink/15 text-vibrant-pink border-vibrant-pink/30"
                  }`}>
                    {selectedOption.isCorrect ? "✅ 올바른 지도 (정답)" : "❌ 절차/고시 위반 (오답)"}
                  </span>
                </div>

                {/* Selected Choice Recall */}
                <div className={`p-4 rounded-2xl border-2 ${
                  selectedOption.isCorrect
                    ? isLightMode
                      ? "bg-emerald-50/70 border-emerald-200"
                      : "bg-emerald-950/20 border-emerald-800/40"
                    : isLightMode
                    ? "bg-rose-50/70 border-rose-200"
                    : "bg-vibrant-pink/10 border-vibrant-pink-dark/40"
                }`}>
                  <span className={`text-[10px] font-mono font-bold block uppercase ${isLightMode ? "text-slate-500" : "text-slate-300"}`}>
                    {nickname.trim() || "김"} 교사의 실행 대처:
                  </span>
                  <p className={`text-xs mt-1 font-extrabold leading-relaxed ${isLightMode ? "text-slate-900" : "text-white"}`}>
                    {selectedOption.text}
                  </p>
                </div>

                {/* Law Ground Explanation */}
                <div className={`space-y-1.5 p-4 rounded-2xl border-2 ${
                  isLightMode ? "bg-amber-50 border-amber-200" : "bg-vibrant-bg/85 border-vibrant-blue"
                }`}>
                  <span className={`text-[10px] font-mono font-bold uppercase tracking-wide block ${isLightMode ? "text-amber-800" : "text-vibrant-yellow"}`}>
                    📜 교원 고시 지침 및 법률 해설
                  </span>
                  <p className={`text-xs leading-relaxed font-extrabold whitespace-pre-line ${isLightMode ? "text-slate-800" : "text-slate-200"}`}>
                    {selectedOption.explanation}
                  </p>
                  <div className={`text-[10px] font-mono mt-2 border px-2 py-1 rounded w-max ${
                    isLightMode ? "bg-amber-100 border-amber-300 text-amber-900" : "bg-vibrant-blue border-vibrant-card text-vibrant-yellow"
                  }`}>
                    출제 법치: {currentScenario.ground}
                  </div>
                </div>

                {/* Live Gemini Coach Clinic (AI Response) */}
                <div className={`space-y-2 border-t pt-4 ${isLightMode ? "border-amber-100" : "border-vibrant-blue/60"}`}>
                  <span className={`text-[10px] font-mono font-bold uppercase tracking-widest flex items-center space-x-1.5 ${
                    isLightMode 
                      ? isFallbackCritique ? "text-slate-600" : "text-amber-805"
                      : isFallbackCritique ? "text-amber-400" : "text-vibrant-pink"
                  }`}>
                    <Sparkles className={`w-3.5 h-3.5 ${isFallbackCritique ? "text-indigo-400" : "animate-pulse text-vibrant-pink"}`} />
                    <span>
                      {isFallbackCritique 
                        ? "수석교사의 비밀 서첩 피드백 [고시 지침 DB 가동]" 
                        : "베테랑 수석교사의 AI Clinic 피드백 [실시간 AI 진단]"}
                    </span>
                  </span>
                  
                  {loadingCritique ? (
                    <div className={`flex flex-col items-center justify-center py-6 space-y-2 rounded-2xl border-2 ${
                      isLightMode ? "bg-amber-50/50 border-amber-200" : "bg-vibrant-bg/50 border-vibrant-blue"
                    }`}>
                      <div className={`w-6 h-6 border-2 border-t-transparent rounded-full animate-spin ${
                        isLightMode ? "border-amber-550" : "border-vibrant-pink"
                      }`} />
                      <p className={`text-[11px] font-mono animate-pulse ${isLightMode ? "text-amber-800" : "text-vibrant-pink"}`}>
                        수석교사님께서 {nickname.trim() || "김"} 교사의 상황 대처 동향을 채점 평가 중이십니다...
                      </p>
                    </div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`border-2 p-4 rounded-2xl text-xs font-bold leading-relaxed flex items-start space-x-2.5 ${
                        isLightMode ? "bg-amber-50/80 border-amber-200 text-amber-900" : "bg-vibrant-purple/15 border-vibrant-purple-dark text-vibrant-pink"
                      }`}
                    >
                      <span className="text-base text-amber-800">🧑‍🏫</span>
                      <p className={`italic whitespace-pre-line ${isLightMode ? "text-slate-900" : "text-white"}`}>
                        "{aiCritique}"
                      </p>
                    </motion.div>
                  )}
                </div>
              </div>

              {/* Action Area footer */}
              <div className={`border-t pt-4 flex items-center justify-end space-x-2 shrink-0 ${isLightMode ? "border-amber-100" : "border-vibrant-blue/60"}`}>
                {!selectedOption.isCorrect && lives <= 0 ? (
                  <button
                    onClick={() => {
                      setShowFeedbackModal(false);
                      setIsGameOver(true);
                    }}
                    className={`font-bold text-xs px-5 py-2.5 rounded-xl border transition-all focus:outline-none cursor-pointer ${
                      isLightMode 
                        ? "bg-amber-600 hover:bg-amber-700 text-white border-amber-700" 
                        : "bg-vibrant-pink hover:bg-vibrant-pink/90 text-white border-vibrant-pink-dark"
                    }`}
                  >
                    결과서 수령하기
                  </button>
                ) : (
                  <button
                    onClick={handleNextRound}
                    className={`font-extrabold text-xs px-5 py-2.5 rounded-xl shadow-lg border-2 hover:scale-[1.01] transition-all flex items-center space-x-1 focus:outline-none cursor-pointer ${
                      isLightMode
                        ? "bg-gradient-to-tr from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white border-amber-500"
                        : "bg-gradient-to-tr from-vibrant-yellow to-vibrant-pink hover:to-vibrant-pink-hover text-vibrant-bg border-vibrant-yellow/40"
                    }`}
                  >
                    <span className={`font-extrabold ${isLightMode ? "text-white" : "text-vibrant-bg"}`}>다음 라운드 전진</span>
                    <ArrowRight className={`w-3.5 h-3.5 font-extrabold ${isLightMode ? "text-white" : "text-vibrant-bg"}`} />
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer copyright */}
      <footer className={`border-t-4 py-4 text-center text-[10px] font-mono transition-colors ${
        isLightMode 
          ? "border-amber-450 text-slate-800 bg-yellow-400/35"
          : "border-vibrant-blue text-slate-400 bg-vibrant-bg"
      }`}>
        <p>© 2026 MINISTRY OF ETHICAL CLASSROOM EDUCATION. ALL LEGAL DISCIPLINE RESERVED.</p>
        <p className="mt-0.5 text-slate-500">Powered by Gemini-3.5-flash AI Clinic Engine & Web Audio Synth</p>
      </footer>
    </div>
  );
}
