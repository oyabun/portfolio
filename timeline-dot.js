(function () {
  "use strict";
  // The pink marker on the resume timeline is a sticky CSS dot (see .cv-timeline::before).
  // This adds the one thing CSS cannot: a pulse on each job's dot as the marker passes over it.
  var tl = document.querySelector(".cv-timeline");
  if (!tl) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function update() {
    var r = tl.getBoundingClientRect();
    // marker centre: pinned at 45% of the viewport, held between the timeline's first and last dot
    var pinned = window.innerHeight * 0.45;
    var y = Math.min(Math.max(pinned, r.top + 5), r.bottom - 13) + 6.5;
    var jobs = tl.querySelectorAll(".cv-job"); // re-queried: resume-live.js re-renders the list
    for (var i = 0; i < jobs.length; i++) {
      var dot = jobs[i].getBoundingClientRect().top + 11.5; // the job dot's centre
      var over = Math.abs(dot - y) < 9;
      var was = jobs[i].hasAttribute("data-over");
      if (over && !was) {
        jobs[i].setAttribute("data-over", "");
        if (!reduce) {
          // restart the pulse on every new pass; it is removed when it finishes, not when the marker leaves
          jobs[i].classList.remove("at");
          void jobs[i].offsetWidth;
          jobs[i].classList.add("at");
        }
      } else if (!over && was) {
        jobs[i].removeAttribute("data-over");
      }
    }
  }
  // nine dots at most, so measuring on every scroll event is cheap enough to skip frame throttling
  tl.addEventListener("animationend", function (e) {
    if (e.animationName === "cv-pulse" && e.target.classList) e.target.classList.remove("at");
  });
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
})();
