// MathJax 4.1.3 with the original TeX fonts, served with this website.
// MathML remains readable when JavaScript is unavailable.
window.MathJax = {
  loader: { paths: { fonts: 'vendor' } },
  output: { font: 'mathjax-tex' },
  startup: {
    pageReady() {
      return MathJax.startup.defaultPageReady().then(() => {
        for (const equation of document.querySelectorAll('.equation')) {
          const hint = document.createElement('p');
          hint.className = 'equation-help';
          hint.textContent = 'Scroll horizontally to read the full equation.';
          equation.after(hint);
          const update = () => {
            const overflow = equation.scrollWidth > equation.clientWidth + 2;
            hint.hidden = !overflow;
            if (overflow) {
              equation.tabIndex = 0;
              equation.setAttribute('role', 'region');
              equation.setAttribute('aria-label', 'Scrollable equation');
            } else {
              equation.removeAttribute('tabindex');
              equation.removeAttribute('role');
              equation.removeAttribute('aria-label');
            }
          };
          new ResizeObserver(update).observe(equation);
          update();
        }
      });
    }
  }
};
