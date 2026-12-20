"use client";

import { useEffect, useRef } from "react";
import styles from "./history.module.css";

// NumberFlow's default transform timing (barvian/number-flow, lite.ts).
const easing = "linear(0,.005,.019,.039,.066,.096,.129,.165,.202,.24,.278,.316,.354,.39,.426,.461,.494,.526,.557,.586,.614,.64,.665,.689,.711,.731,.751,.769,.786,.802,.817,.831,.844,.856,.867,.877,.887,.896,.904,.912,.919,.925,.931,.937,.942,.947,.951,.955,.959,.962,.965,.968,.971,.973,.976,.978,.98,.981,.983,.984,.986,.987,.988,.989,.99,.991,.992,.992,.993,.994,.994,.995,.995,.996,.996,.9963,.9967,.9969,.9972,.9975,.9977,.9979,.9981,.9982,.9984,.9985,.9987,.9988,.9989,1)";

export function EventNumber({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    if (!el || reduce.matches || !CSS.supports("animation-timing-function", easing)) return;
    let played = false;
    const animations: Animation[] = [];
    const stop = () => {
      for (const animation of animations) animation.cancel();
      animations.length = 0;
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return stop();
      if (played || document.hidden || reduce.matches) return;
      played = true;
      for (const digit of el.querySelectorAll("[data-digit]")) {
        animations.push(digit.animate(
          [{ transform: "translateY(0)" }, { transform: "translateY(calc(1em - 100%))" }],
          { duration: 900, easing },
        ));
      }
    });
    observer.observe(el);
    reduce.addEventListener("change", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      observer.disconnect();
      reduce.removeEventListener("change", stop);
      document.removeEventListener("visibilitychange", stop);
      stop();
    };
  }, []);

  // The last row is the actual digit, including before hydration.
  return (
    <span ref={ref} className="inline-flex align-middle leading-none tabular-nums">
      <span className="sr-only">{value}</span>
      {Array.from(value, (char, i) => {
        const n = Number(char);
        const key = `${value}-${i}`;
        if (Number.isNaN(n)) return <span aria-hidden="true" key={key}>{char}</span>;
        return (
          <span aria-hidden="true" key={key} className="h-[1em] overflow-hidden">
            <span
              className={styles.digit}
              data-digit={Array.from({ length: n || 10 }, (_, d) => d).join("\n")}
            >{char}</span>
          </span>
        );
      })}
    </span>
  );
}
