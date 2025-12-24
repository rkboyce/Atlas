define(
  (require, exports) => {
    const ko = require('knockout');
    const buildRoutes = require('./routes');

    return {
      title: ko.i18n ? ko.i18n('navigation.assistant', 'Assistant') : 'Assistant',
      buildRoutes,
      navUrl: () => '#/assistant',
      icon: 'magic',
      statusCss: () => '',
    };
  }
);
