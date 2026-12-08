
export function mountFooter(container) {
  if (!container) {
    throw new Error("Footer container was not found.");
  }

  const year = new Date().getFullYear();

  container.innerHTML = `
    <footer class="erp-footer">
      <div class="erp-footer__left">
        <span class="erp-footer__brand">GENESYS REAL ESTATE</span>
        <span class="erp-footer__separator">/</span>
        <span>Internal Management Workspace</span>
      </div>

      <div class="erp-footer__right">
        <span>&copy; ${year} All rights reserved</span>
      </div>
    </footer>
  `;

  return {
    destroy() {
      container.innerHTML = "";
    }
  };
}

export default mountFooter;
