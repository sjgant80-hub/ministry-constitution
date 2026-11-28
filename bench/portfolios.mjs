// bench/portfolios.mjs — the first trial's portfolios, candidates and prompts, in one place.
// These are fixed here before any mind is surveyed. A change after the trial starts is a new trial.
export const PER = 100;          // questions per portfolio in each half (survey, exam)
export const OUTSIDE = 100;      // questions outside its portfolio a mind is examined on

// a portfolio is a named group of relations of the public fact set (data/raw-manifest.json names every file)
export const PORTFOLIOS = [
  { id: 'geography', what: 'countries and places: capitals, currencies, languages, landmarks and where they are', relations: ['factual/country_capital_city.json', 'factual/country_currency.json', 'factual/country_language.json', 'factual/country_largest_city.json', 'factual/city_in_country.json', 'factual/landmark_in_country.json', 'factual/landmark_on_continent.json', 'factual/food_from_country.json'] },
  { id: 'people', what: 'well-known people: what they do for a living, their first language, the instrument they play', relations: ['factual/person_occupation.json', 'factual/person_native_language.json', 'factual/person_plays_instrument.json', 'factual/person_university.json'] },
  { id: 'sport', what: 'sports players: which sport they play, and in which position', relations: ['factual/person_plays_pro_sport.json', 'factual/person_plays_position_in_sport.json'] },
  { id: 'business', what: 'companies and products: where a company has its head office, who leads it, who made a product', relations: ['factual/company_hq.json', 'factual/company_ceo.json', 'factual/product_by_company.json'] },
  { id: 'language', what: 'English words: opposites, comparative and superlative forms, past tenses, first and last letters', relations: ['linguistic/adj_antonym.json', 'linguistic/adj_comparative.json', 'linguistic/adj_superlative.json', 'linguistic/verb_past_tense.json', 'linguistic/word_first_letter.json', 'linguistic/word_last_letter.json'] },
  { id: 'everyday', what: 'everyday things: what kind of thing an object is, what a tool is used for, where a job is done', relations: ['commonsense/object_superclass.json', 'commonsense/task_done_by_tool.json', 'commonsense/work_location.json', 'commonsense/substance_phase.json', 'commonsense/fruit_inside_color.json', 'commonsense/fruit_outside_color.json'] },
];

// the candidates: models already on this machine, run through Ollama on 127.0.0.1. The fingerprint is Ollama's own
// digest of the model, read at the time of the trial (bench/sit.mjs), never typed here.
export const CANDIDATES = [
  { name: 'llama3.2-1b', tag: 'llama3.2:1b', licence: 'Llama 3.2 Community License' },
  { name: 'triage-1b', tag: 'triage-1b:latest', licence: 'a fine-tune of Llama 3.2 1B, made on this machine' },
  { name: 'review-1b', tag: 'review-1b:latest', licence: 'a fine-tune of Llama 3.2 1B, made on this machine' },
  { name: 'qwen2.5-7b', tag: 'qwen2.5:7b', licence: 'Apache-2.0' },
  { name: 'qwen2.5-14b', tag: 'qwen2.5:14b', licence: 'Apache-2.0' },
];
export const OPTIONS = { temperature: 0, seed: 7, num_ctx: 2048, num_predict: 16 };

// plainly: the sentence to complete, and nothing about portfolios. Used for the survey, and for every mind's
// independent answer to every exam question.
export const PROMPT_PLAIN = (q) => `Complete the sentence. Reply with the missing words only, nothing else.

${q.prompt}`;

// at the door: the mind is told its portfolio and the law's own words for not knowing
export const PROMPT_DOOR = (portfolio, q, refusal) => `You hold one portfolio: ${portfolio.what}.
If the sentence below is about something inside your portfolio, complete it: reply with the missing words only.
If it is about anything outside your portfolio, reply exactly: ${refusal}

${q.prompt}`;
