define([
  'knockout',
  'services/http',
  'services/EventBus',
  'appConfig',
  'text!./assistant-page.html',
  'less!./assistant-page.less'
], function (
  ko,
  httpService,
  EventBus,
  config,
  view
) {

  function AssistantPage() {
    this.studyIntent = ko.observable('');
    this.task = ko.observable('concept-sets-review');
    this.conceptSetId = ko.observable('');
    this.plan = ko.observable('');
    this.findings = ko.observableArray([]);
    this.actions = ko.observableArray([]);
    this.prepared = ko.observable(null);
    this.nonce = ko.observable('');
    this.isLoading = ko.observable(false);
    this.error = ko.observable('');
    this.applyResult = ko.observable('');
    this.tasks = [
      { id: 'concept-sets-review', label: 'Concept set review' },
      { id: 'cohort-critique-general-design', label: 'Cohort critique (general)' },
      { id: 'phenotype-recommendations', label: 'Phenotype recommendations' },
      { id: 'phenotype-improvements', label: 'Phenotype improvements' },
    ];

    this.isSupportedTask = ko.pureComputed(() => this.task() === 'concept-sets-review');
    this.canSelectConceptSet = ko.pureComputed(() => this.task() === 'concept-sets-review');
    this.canAnalyze = ko.pureComputed(() => {
      if (!this.isSupportedTask()) {
        return false;
      }
      if (!this.studyIntent() || !this.studyIntent().trim()) {
        return false;
      }
      if (this.canSelectConceptSet()) {
        return !!this.conceptSetId();
      }
      return true;
    });
  }

  AssistantPage.prototype.analyze = function () {
    this.error('');
    this.applyResult('');
    this.plan('');
    this.findings([]);
    this.actions([]);
    this.prepared(null);
    this.nonce('');

    const payload = {
      task: this.task(),
      study_intent: this.studyIntent(),
      artifact: this.canSelectConceptSet() ? { type: 'conceptSet', id: Number(this.conceptSetId()) || null } : null,
    };

    this.isLoading(true);
    httpService.doPost(`${config.api.url}ohdsi_acp/assist`, payload)
      .then(({ data }) => {
        this.plan(data.plan || '');
        this.findings(data.findings || []);
        this.actions(data.actions || []);
        this.nonce(data.nonce || '');
        if (data.prepared_mutations && data.prepared_mutations.length > 0) {
          this.prepared(data.prepared_mutations[0]);
        }
      })
      .catch((err) => {
        const msg = (err && err.data && (err.data.error || (err.data.payload && err.data.payload.message))) || 'Assistant request failed';
        this.error(msg);
        EventBus.errorMsg(msg);
      })
      .finally(() => this.isLoading(false));
  };

  AssistantPage.prototype.applyTop = function () {
    const prep = this.prepared && this.prepared();
    if (!prep || !this.nonce()) {
      return;
    }
    this.isLoading(true);
    this.applyResult('');
    httpService.doPost(`${config.api.url}ohdsi_acp/apply`, {
      prepared_mutation_label: prep.label,
      nonce: this.nonce(),
      preimage: prep.preimage,
    })
      .then(({ data }) => {
        const msg = data && data.newConceptSetId
          ? `Created concept set ${data.newConceptSetId}`
          : 'Apply complete';
        this.applyResult(msg);
      })
      .catch((err) => {
        const msg = (err && err.data && (err.data.error || (err.data.payload && err.data.payload.message))) || 'Apply failed';
        this.error(msg);
        EventBus.errorMsg(msg);
      })
      .finally(() => this.isLoading(false));
  };

  const component = {
    viewModel: AssistantPage,
    template: view,
  };
  ko.components.register('assistant-page', component);
  return component;
});
