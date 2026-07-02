// Simple Hash-like router matching URL history or SPA states
export class Router {
  constructor(routes, outletElement) {
    this.routes = routes;
    this.outlet = outletElement;
    this.currentRoute = null;

    // Listen to history changes
    window.addEventListener('popstate', () => this.handleRouteChange());
    
    // Intercept clicks on links with data-link attribute
    document.addEventListener('click', (e) => {
      const link = e.target.closest('[data-link]');
      if (link) {
        e.preventDefault();
        this.navigate(link.getAttribute('href'));
      }
    });
  }

  navigate(url) {
    window.history.pushState(null, null, url);
    this.handleRouteChange();
  }

  async handleRouteChange() {
    const path = window.location.pathname;
    
    // Match route
    let matched = null;
    let params = {};

    for (const route of this.routes) {
      const paramKeys = [];
      const regexPath = route.path
        .replace(/:([^\/]+)/g, (_, key) => {
          paramKeys.push(key);
          return '([^\/]+)';
        })
        .replace(/\//g, '\\/');
      
      const match = path.match(new RegExp(`^${regexPath}$`));
      if (match) {
        matched = route;
        params = paramKeys.reduce((acc, key, index) => {
          acc[key] = match[index + 1];
          return acc;
        }, {});
        break;
      }
    }

    // Default route to Feed
    if (!matched) {
      matched = this.routes.find(r => r.path === '/');
    }

    if (matched) {
      this.currentRoute = matched;
      
      // Update Active Navigation Item UI
      document.querySelectorAll('.bottom-nav .nav-item').forEach(item => {
        item.classList.remove('active');
        const itemPath = item.getAttribute('data-path');
        if (itemPath === matched.path || (matched.path.startsWith('/profile') && itemPath === '/profile')) {
          item.classList.add('active');
        }
      });

      // Clear main content and add fade animation
      this.outlet.innerHTML = `<div class="page-fade-in" id="current-view-container"></div>`;
      const viewContainer = document.getElementById('current-view-container');
      
      try {
        await matched.render(viewContainer, params);
      } catch (err) {
        console.error('Error rendering page:', err);
        viewContainer.innerHTML = `
          <div style="padding: 40px 24px; text-align: center;">
            <p style="color: var(--text-secondary);">Something went wrong while loading this page.</p>
            <button class="btn-primary" style="margin-top: 16px; display: inline-flex; width: auto;" onclick="window.location.reload()">Reload</button>
          </div>
        `;
      }
    }
  }
}
