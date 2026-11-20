// Efek scroll dengan Motion: judul menjauh, kata raksasa bergeser, garis label tergambar,
// pita logo terdorong kecepatan scroll. Semua mati bila "kurangi animasi" aktif.
import { animate, scroll } from "motion";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function initScrollFx(pageTitle: string) {
  if (reduce) return;
  const page = document.querySelector<HTMLElement>(".page");
  if (!page) return;

  // 1) judul halaman perlahan menjauh & memudar saat dilewati
  const head = document.querySelector<HTMLElement>(".page-head, .hero-intro");
  if (head) {
    scroll(
      animate(head, { y: [0, -90], opacity: [1, 0.2] }, { ease: "linear" }),
      { target: head, offset: ["start 90px", "end start"] },
    );
  }

  // 2) kecepatan scroll diteruskan ke pita logo Skill (ikut terdorong saat halaman di-scroll)
  if (document.querySelector(".marquee")) {
    scroll((_progress: number, info: { y: { velocity: number } }) => {
      document.dispatchEvent(new CustomEvent("fx:velocity", { detail: info.y.velocity }));
    });
  }
}
