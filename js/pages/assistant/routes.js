define(
  (require, factory) => {
    const { AuthorizedRoute } = require('pages/Route');
    function routes(router) {
      return {
        '/assistant': new AuthorizedRoute(() => {
          require(['./assistant-page'], function () {
            router.setCurrentView('assistant-page');
          });
        }),
      };
    }

    return routes;
  }
);
