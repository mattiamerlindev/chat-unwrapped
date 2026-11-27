// Words of MIN_WORD_LENGTH or more that carry no meaning on their own. Shorter words are dropped anyway.
const EN =
  'about above after again against all also and any are aren because been before being below between both but can cannot could did didn does doesn doing don down during each few for from further had hadn has hasn have haven having her here hers herself him himself his how its itself just let lol more most mustn myself nor not now off once only other ought our ours ourselves out over own same shan she should shouldn some such than that the their theirs them themselves then there these they this those through too under until very was wasn were weren what when where which while who whom why will with won would wouldn yeah yes you your yours yourself yourselves';

const IT =
  'abbiamo agli alla alle allo anche ancora avere aveva avevo che chi coi col come con contro cosa così cui dagli dai dal dalla dalle dallo degli dei del dell della delle dello dentro dopo dove ecco era erano essere fra gli hai hanno lei loro lui mai mentre mia mie miei mio molto nei nel nella nelle nello noi non nostra nostre nostri nostro per perché però più poi proprio quale quando quanto quella quelle quelli quello questa queste questi questo qui sei sia siamo siete sono sopra sotto sta stai stato stesso sua sue suo suoi sul sulla sulle sullo tra tua tue tuo tuoi tutta tutte tutti tutto una uno vai voi vostra vostro solo ora adesso sempre comunque cmq fare fatto già vero perche xke';

export const STOPWORDS = new Set(`${EN} ${IT}`.split(' '));
