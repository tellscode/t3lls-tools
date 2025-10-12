import Head from 'next/head'
import customStyles from './timer.module.scss'

import Segment from '../components/tooth timer/Segment';
import Cell from '../components/tooth timer/Cell';
import ScrollWheel from '../components/multi purpose/DateTimePicker/ScrollWheel';
import Header from '../components/multi purpose/header';
import Footer from '../components/multi purpose/footer';
import Icon from '../components/multi purpose/icons';
import { RadioControl } from '../components/multi purpose/controls';

import { useState, useEffect, useRef } from 'react';

const surfaceKeys = ['outer', 'chewing', 'inner'] as const;
const surfaceMinuteOptions = Array.from({ length: 60 }, (_, index) => index);
const surfaceSecondOptions = Array.from({ length: 60 }, (_, index) => index);
const surfaceDurationOptions = Array.from({ length: 300 }, (_, index) => index + 1);

type TimerMode = 'full' | 'surface';
type SurfaceTimeDraft = Record<typeof surfaceKeys[number], number>;

export default function Home() {

  const [config, setConfig] = useState({
    outer: {
      name: "Outer Surface",
      time: 15,
      styles: {
        radius: 180,
        stroke: 3,
        reversed: true,
        beforecolor: "#222222",
        startcolor: "#555555",
        endcolor: "#AAFFAA",
        donecolor: "#00FF00"
      }
    },
    chewing: {
      name: "Chewing Surface",
      time: 15,
      styles: {
        radius: 170,
        stroke: 3,
        reversed: true,
        beforecolor: "#222222",
        startcolor: "#555555",
        endcolor: "#AAFFAA",
        donecolor: "#00FF00"
      }
    },
    inner: {
      name: "Inner Surface",
      time: 15,
      styles: {
        radius: 160,
        stroke: 3,
        reversed: true,
        beforecolor: "#222222",
        startcolor: "#555555",
        endcolor: "#AAFFAA",
        donecolor: "#00FF00"
      }
    }
  });

  const [percentages, setPercentages] = useState({
    outer: {
      tl: 0,
      tr: 0,
      bl: 0,
      br: 0
    },
    chewing: {
      tl: 0,
      tr: 0,
      bl: 0,
      br: 0
    },
    inner: {
      tl: 0,
      tr: 0,
      bl: 0,
      br: 0
    }
  });

  const [fullfilled, setFullfilled] = useState({
    outer: 0,
    chewing: 0,
    inner: 0
  });

  // - - -

  let iterateOrder = ["tl", "tr", "bl", "br"];
  let baseOrder = ["tl", "tr", "br", "bl"];
  let basePoints = {
    top: 4.5,
    right: 5.5,
    bot: 6.5,
    left: 7.5
  }

  const [startingPoint, setStartingPoint] = useState("left")
  const [clockwise, setClockwise] = useState(false)

  const [segmentOrder, setSegmentOrder] = useState(["bl", "br", "tr", "tl"]);
  const [timerMode, setTimerMode] = useState<TimerMode>('full');
  const [settingsMode, setSettingsMode] = useState<TimerMode>('full');
  const [fullTimeDraft, setFullTimeDraft] = useState(180);
  const [surfaceTimeDraft, setSurfaceTimeDraft] = useState<SurfaceTimeDraft>({
    outer: 15,
    chewing: 15,
    inner: 15,
  });

  const [showSettings, setShowSettings] = useState(false);

  const rotation = { tl: 180, tr: 270, bl: 90, br: 0 }

  // - - - COLOR RELATED - - -

  const getColor = (percentage, beforeC, startC, endC, doneC) => {

    if (percentage == 0) {
      return beforeC;
    } else if (percentage == 1) {
      return doneC;
    }

    const r1 = parseInt(startC.slice(1, 3), 16);
    const g1 = parseInt(startC.slice(3, 5), 16);
    const b1 = parseInt(startC.slice(5, 7), 16);

    const r2 = parseInt(endC.slice(1, 3), 16);
    const g2 = parseInt(endC.slice(3, 5), 16);
    const b2 = parseInt(endC.slice(5, 7), 16);

    const r = Math.round(r1 + (r2 - r1) * percentage);
    const g = Math.round(g1 + (g2 - g1) * percentage);
    const b = Math.round(b1 + (b2 - b1) * percentage);

    return `rgb(${r}, ${g}, ${b})`;
  };

  const calcPercentages = (ms, config: Object) => {
    let tmp = {};
    let time = calcTime(config, timerMode) - ms;

    Object.entries(config).forEach(([surface, config]) => {
      tmp[surface] = {};

      segmentOrder.forEach((quadrant) => {
        const segmentDuration = config.time;
        if (time == 0) {
          tmp[surface][quadrant] = 0;
        } else if (time > segmentDuration * 1000) {
          tmp[surface][quadrant] = 1;
          time -= segmentDuration * 1000;
        } else if (time > 0) {
          tmp[surface][quadrant] = time / (segmentDuration * 1000);
          time = 0;
        }
      });
    });

    calcFullfilled(tmp);

    return tmp;
  }
  
  const calcFullfilled = (percentages) => {
    let tmp = {
      outer: 0,
      chewing: 0,
      inner: 0
    };

    Object.entries(percentages).forEach(([surface, percentages]) => {
      Object.entries(percentages).forEach(([quadrant, percentage]) => {
        if (percentage == 1) {
          tmp[surface] += 1;
        }
      });
    });

    setFullfilled(tmp);
  }

  // - Amount of surfaces that are currently fullfilled
  const calcTotalFullfilled = (fullfilled) => {
    let tmp = 0;

    Object.values(fullfilled).forEach((value: number) => {
      tmp += value;
    });

    return tmp;
  }

  // - Name of the surface that is currently unfullfilled
  const calcCurrentFullfilled = (fullfilled) => {
    let throwIt = null;

    Object.entries(fullfilled).some(([key, value]) => {
      if (value != 4) {
        throwIt = [config[key].name, value];
        return true;
      }
    });

    if (throwIt !== null) {
      return throwIt
    }

    let keys = Object.keys(fullfilled);
    return [config[keys[keys.length - 1]].name, 4]
  }

  // - - - CONFIG RELATED - - -

  function toggleShowSettings() {

    if (running) {
      toggleTimer();
    }

    if (showSettings) {
      // Settings are applied by the controls as they change.
    } else {
      setSettingsMode(timerMode);
      setFullTimeDraft(Math.max(1, Math.round(calcTime(config) / 1000)));
      setSurfaceTimeDraft(surfaceKeys.reduce((draft, surface) => ({
        ...draft,
        [surface]: config[surface].time,
      }), {} as SurfaceTimeDraft));
    }

    setShowSettings((previous) => !previous);
  }

  function getSegmentOrder(clockwise: boolean, startingPoint: string) {
    let start = basePoints[startingPoint] + (clockwise ? 0.5 : -0.5);
    let tmpOrder = [];
    for (let i = 0; i > -4 && i < 4; clockwise ? i++ : i--) {
      tmpOrder.push(baseOrder[(start + i + 4) % 4]);
    }

    return tmpOrder;
  }

  function applySettings(
    nextFullTimeDraft = fullTimeDraft,
    nextSurfaceTimeDraft = surfaceTimeDraft,
  ) {
    const nextConfig = { ...config };

    surfaceKeys.forEach((surface) => {
      nextConfig[surface] = {
        ...config[surface],
        time: Math.max(1, settingsMode === 'full'
          ? nextFullTimeDraft / (surfaceKeys.length * 4)
          : nextSurfaceTimeDraft[surface]),
        styles: {
          ...config[surface].styles,
          reversed: !clockwise,
        },
      };
    });

    setConfig(nextConfig);
    setTimerMode(settingsMode);
    setSegmentOrder(getSegmentOrder(clockwise, startingPoint));
    animateDurationChange(calcTime(nextConfig));
    setMsStop(0);
  }

  function updateSurfaceTime(surface: typeof surfaceKeys[number], seconds: number) {
    const nextSurfaceTimeDraft = {
      ...surfaceTimeDraft,
      [surface]: Math.max(1, seconds),
    };

    setSurfaceTimeDraft(nextSurfaceTimeDraft);
    applySettings(fullTimeDraft, nextSurfaceTimeDraft);
  }

  // - - - TIMER RELATED - - -

  const [ms, setMs] = useState(calcTime(config));
  const [running, setRunning] = useState(false);
  const [startTime, setStartTime] = useState(0);
  const [msStop, setMsStop] = useState(0);
  const durationTransitionRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isDurationTransitioningRef = useRef(false);


  // calculate the time that should be counted down
  function calcTime(config: Object) {
    let tmp = 0;

    Object.entries(config).forEach(([surface, surfaceConfig]) => {
      tmp += surfaceConfig.time * 1000 * 4;
    });

    return tmp;
  }

  function animateDurationChange(targetMs: number) {
    if (durationTransitionRef.current !== null) {
      clearInterval(durationTransitionRef.current);
    }

    isDurationTransitioningRef.current = true;
    const startMs = ms;
    const difference = targetMs - startMs;

    if (difference === 0) {
      isDurationTransitioningRef.current = false;
      setMs(targetMs);
      return;
    }

    const startedAt = Date.now();
    const transitionDuration = 650;

    durationTransitionRef.current = setInterval(() => {
      const progress = Math.min(1, (Date.now() - startedAt) / transitionDuration);
      setMs(Math.round(startMs + difference * progress));

      if (progress === 1) {
        clearInterval(durationTransitionRef.current!);
        durationTransitionRef.current = null;
        isDurationTransitioningRef.current = false;
      }
    }, 16);
  }

  // convert to mm:ss:ms
  function formatTime(ms, padMinutes = true) {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const milliseconds = Math.floor((ms % 1000) / 10);

    const formattedMinutes = padMinutes ? String(minutes).padStart(2, "0") : String(minutes);
    const formattedSeconds = String(seconds).padStart(2, "0");
    const formattedMilliseconds = String(milliseconds).padStart(2, "0");

    return `${formattedMinutes}:${formattedSeconds}:${formattedMilliseconds}`;
  }

  function formatTimerDisplay(ms) {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const milliseconds = Math.floor((ms % 1000) / 10);

    return `${minutes}:${String(seconds).padStart(2, "0")}:${String(milliseconds).padStart(2, "0")}`;
  }

  // - - - EVENT HANDLERS - - -

  function toggleTimer() {
    setStartTime(Date.now());
    if (ms == 0) {
      setMs(calcTime(config));
      setMsStop(0);
    }
    setRunning((previous) => !previous);
    if (!running) {
      setMsStop(calcTime(config) - ms);
    }
  }

  // - - - USE EFFECTS - - -
  
  const intervalRef = useRef();

  // update this shitty stuff

  useEffect(() => {

    const decrease = async () => {
      if (ms >= 10 && running) {
        intervalRef.current = setInterval(() => {
          setMs(calcTime(config) - (Date.now() - startTime + msStop))
        }, 10) as any;
      } else if (ms < 10) {
        setMs(0);
        setRunning(false);
        setMsStop(0);
      }
    };

    decrease();
    if (!isDurationTransitioningRef.current) {
      setPercentages(calcPercentages(ms, config) as any);
    }

    return () => {
      clearInterval(intervalRef.current);
    };
  }, [ms, running, config, segmentOrder, timerMode]);

  // - - - INIT - - -

  useEffect(() => {
    setMs(calcTime(config));
    setPercentages(calcPercentages(ms, config) as any);
  }, []);

  useEffect(() => {
    return () => {
      if (durationTransitionRef.current !== null) {
        clearInterval(durationTransitionRef.current);
      }
    };
  }, []);

  // - - - RENDER - - -

  const fullMinutes = Math.floor(fullTimeDraft / 60);
  const fullSeconds = fullTimeDraft % 60;
  const fullQuarterSeconds = Math.max(1, Math.round(fullTimeDraft / (surfaceKeys.length * 4)));

  return (
    <div className={customStyles.page}>

      <Head>
        <title>t3lls tooth timer</title>
        <link rel="icon" href="https://t3lls.com/data/media/t3.ico" />
      </Head>

      <Header title="Tooth Timer" />
      <main className={customStyles.main}>

        <div className={customStyles.timerCanvas} onClick={toggleTimer} aria-label={running ? 'Pause timer' : 'Start timer'}>
          <div className={customStyles.circles}>
            {Object.entries(config).map(([surface, surfaceConfig]: any) => (
              <div key={surface} className={customStyles.grid2x2}>
                {iterateOrder.map((quadrant) => (
                  <Segment
                    key={`${surface}-${quadrant}`}
                    radius={surfaceConfig.styles.radius}
                    stroke={surfaceConfig.styles.stroke}
                    rotation={rotation[quadrant]}
                    percentage={percentages[surface][quadrant]}
                    reversed={surfaceConfig.styles.reversed}
                    background={surfaceConfig.styles.beforecolor}
                    foreground={getColor(percentages[surface][quadrant], surfaceConfig.styles.beforecolor, surfaceConfig.styles.startcolor, surfaceConfig.styles.endcolor, surfaceConfig.styles.donecolor)}
                  />
                ))}
              </div>
            ))}
          </div>

          <div className={customStyles.inside}>
            <div className={customStyles.time}>
              {formatTimerDisplay(ms)}
            </div>
            <div className={customStyles.fullfilment}>
              <Cell tag={calcCurrentFullfilled(fullfilled)[0]} value={`${calcCurrentFullfilled(fullfilled)[1]}/4`} width={6.7} />
              <br />
              <Cell tag="Total" value={`${calcTotalFullfilled(fullfilled)}/${Object.keys(config).length * 4}`} width={4.3} />
            </div>
          </div>
        </div>

        <button type="button" className={customStyles.settingsButton} onClick={toggleShowSettings} aria-label={showSettings ? 'Close settings' : 'Open settings'}>
          <Icon name={showSettings ? 'x' : 'settings'} size={19} />
          <span>{showSettings ? 'close' : 'settings'}</span>
        </button>

        {showSettings && (
          <aside className={customStyles.settingsBox}>
            <div className={customStyles.settingsHeader}><div><span className={customStyles.eyebrow}>TIMER CONFIG</span><h2>Shape the routine</h2></div><Icon name="settings" size={18} /></div>
            <div className={customStyles.settingsSection}>
              <span className={customStyles.settingLabel}>Starting point</span>
              <div className={customStyles.radioGrid}>
                <RadioControl id="start-top" name="startingpoint" label="Top" checked={startingPoint === 'top'} onChange={() => setStartingPoint('top')} />
                <RadioControl id="start-right" name="startingpoint" label="Right" checked={startingPoint === 'right'} onChange={() => setStartingPoint('right')} />
                <RadioControl id="start-bottom" name="startingpoint" label="Bottom" checked={startingPoint === 'bottom'} onChange={() => setStartingPoint('bottom')} />
                <RadioControl id="start-left" name="startingpoint" label="Left" checked={startingPoint === 'left'} onChange={() => setStartingPoint('left')} />
              </div>
            </div>
            <div className={customStyles.settingsSection}>
              <span className={customStyles.settingLabel}>Direction</span>
              <div className={customStyles.radioGrid}>
                <RadioControl id="rotation-clockwise" name="rotation" label="Clockwise" checked={clockwise} onChange={() => setClockwise(true)} />
                <RadioControl id="rotation-counter" name="rotation" label="Counter-clockwise" checked={!clockwise} onChange={() => setClockwise(false)} />
              </div>
            </div>
            <div className={customStyles.settingsSection}>
              <span className={customStyles.settingLabel}>TIME MODE</span>
              <div className={customStyles.modeSwitch} role="group" aria-label="Timer duration mode">
                <button type="button" className={`${customStyles.modeOption} ${settingsMode === 'full' ? customStyles.modeOptionActive : ''}`} aria-pressed={settingsMode === 'full'} onClick={() => setSettingsMode('full')}>full time</button>
                <button type="button" className={`${customStyles.modeOption} ${settingsMode === 'surface' ? customStyles.modeOptionActive : ''}`} aria-pressed={settingsMode === 'surface'} onClick={() => setSettingsMode('surface')}>per surface & quarter</button>
              </div>
            </div>
            {settingsMode === 'full' ? (
              <div className={customStyles.settingsSection}>
                <div className={customStyles.surfaceSettingHeader}><span className={customStyles.settingLabel}>TOTAL BRUSHING TIME</span><output className={customStyles.totalTimeOutput}>{formatTime(Math.round(fullTimeDraft) * 1000, false)} | {fullQuarterSeconds} sec / quarter &amp; surface</output></div>
                <span className={customStyles.settingHint}>Divided across all twelve segments.</span>
                <div className={customStyles.durationWheels}>
                  <ScrollWheel label="MIN" values={surfaceMinuteOptions} value={fullMinutes} syncKey={fullTimeDraft} orientation="horizontal" onChange={minutes => {
                    const nextFullTimeDraft = minutes * 60 + fullSeconds;
                    setFullTimeDraft(nextFullTimeDraft);
                    applySettings(nextFullTimeDraft, surfaceTimeDraft);
                  }} />
                  <ScrollWheel label="SEC" values={surfaceSecondOptions} value={fullSeconds} syncKey={fullTimeDraft} orientation="horizontal" onChange={seconds => {
                    const nextFullTimeDraft = fullMinutes * 60 + seconds;
                    setFullTimeDraft(nextFullTimeDraft);
                    applySettings(nextFullTimeDraft, surfaceTimeDraft);
                  }} />
                </div>
              </div>
            ) : (
              <div className={customStyles.surfaceSettingsGrid}>
                {surfaceKeys.map(surface => (
                  <div className={customStyles.settingsSection} key={surface}>
                    <div className={customStyles.surfaceWheels}>
                      <ScrollWheel
                        label={`${config[surface].name} in seconds`}
                        values={surfaceDurationOptions}
                        value={surfaceTimeDraft[surface]}
                        syncKey={surfaceTimeDraft[surface]}
                        orientation="horizontal"
                        onChange={seconds => updateSurfaceTime(surface, seconds)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </aside>
        )}

      </main>
      <Footer left="t3lls / routine timer" right={running ? 'session active' : 'session paused'} />

    </div>
  )
}
