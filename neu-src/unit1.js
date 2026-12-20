// Einheit 1 (Buch 1): eigene Inhalte der App. Wörter kommen aus der Wortliste (WORDS),
// Erklärungen, Beispielsätze und Aufgaben sind für die App geschrieben.
// Dialog- und Lesetexte des Buchs sowie die Buchaufnahmen stehen NICHT hier,
// sondern im privaten Paket, das der Nutzer auf seinem Gerät importiert.
window.UNITS = [{
  id: 'ce1-e1', band: 1, n: 1, zh: '你好', title: 'Sich vorstellen', pages: 'Lehrbuch S. 18–26',
  goal: 'Du kannst grüßen, nach dem Namen fragen und dich vorstellen.',
  // Wort, Lektion
  words: [['你好',1],['你',1],['好',1],['我',1],['叫',1],['什么',1],['名字',1],['请问',1],
          ['请',1],['问',1],['呢',1],['认识',1],['很',1],['高兴',1],['小姐',1],['对不起',1],['姓',1],
          ['中文',2],['是',2],['你们',2],['大家',2],
          ['先生',3],['女士',3],['太太',3],['同学',3],['老师',3]],
  // Bedeutungen, die in der App klarer formuliert sind als in der allgemeinen Wortliste
  gloss: {'请问':'darf ich fragen …?','呢':'und …? (Rückfrage)','姓':'mit Familiennamen heißen','小姐':'Fräulein','女士':'Frau, Dame (höflich)','太太':'Ehefrau; Frau … (verheiratet)','请':'bitte; bitten','你好':'hallo, guten Tag','认识':'kennenlernen, kennen','高兴':'froh, erfreut','同学':'Mitschüler, Mitschülerin','老师':'Lehrer, Lehrerin','中文':'Chinesisch (Sprache)'},
  // Namen und Zusatzwörter, die in Sätzen vorkommen (nur zum Antippen und Vorlesen)
  extra: [['安娜','Ānnà','Anna (Name)'],['李','Lǐ','Li (Familienname)'],['李明','Lǐ Míng','Li Ming (Name)'],['王','Wáng','Wang (Familienname)'],
          ['早上好','zǎoshang hǎo','guten Morgen'],['晚上好','wǎnshang hǎo','guten Abend'],['好久不见','hǎojiǔ bú jiàn','lange nicht gesehen']],
  chars: [['你','nǐ','du'],['好','hǎo','gut'],['姓','xìng','Familienname'],['他','tā','er'],['她','tā','sie'],['们','men','Mehrzahl bei Personen']],
  patterns: {
    p1: { title: '叫, 姓 oder 是?', text: '姓 nennt nur den Familiennamen. 叫 nennt den Vornamen oder den ganzen Namen. 是 sagt, wer oder was jemand ist.',
          ex: [['我姓李。','Wǒ xìng Lǐ.','Mein Familienname ist Li.'],['我叫李明。','Wǒ jiào Lǐ Míng.','Ich heiße Li Ming.'],['我是李明。','Wǒ shì Lǐ Míng.','Ich bin Li Ming.']] },
    p2: { title: 'Wortstellung: wer, tut, was', text: 'Der Satz läuft wie im deutschen Hauptsatz: wer, tut, was. Das Verb verändert sich nie. Das Fragewort 什么 steht genau dort, wo in der Antwort die Auskunft steht; die Reihenfolge bleibt gleich.',
          ex: [['你叫什么名字？','Nǐ jiào shénme míngzi?','Wie heißt du?'],['我叫安娜。','Wǒ jiào Ānnà.','Ich heiße Anna.'],['你姓什么？','Nǐ xìng shénme?','Wie ist dein Familienname?']] },
    p3: { title: '呢: „Und du?“', text: 'Mit 呢 gibst du eine Frage zurück, ohne sie zu wiederholen. Es steht am Satzende hinter der Person.',
          ex: [['我叫安娜，你呢？','Wǒ jiào Ānnà, nǐ ne?','Ich heiße Anna, und du?'],['我很高兴，你呢？','Wǒ hěn gāoxìng, nǐ ne?','Ich freue mich, und du?']] },
    p4: { title: 'Anrede: erst der Name, dann der Titel', text: 'Der Familienname steht vor dem Titel: 王先生 ist Herr Wang, 李老师 ist Lehrerin oder Lehrer Li. Zum Grüßen reicht oft Name, Titel und 好.',
          ex: [['王先生，你好！','Wáng xiānsheng, nǐ hǎo!','Guten Tag, Herr Wang!'],['李老师好！','Lǐ lǎoshī hǎo!','Guten Tag, Frau Li! (zur Lehrerin)'],['同学们好！','Tóngxuémen hǎo!','Hallo, liebe Mitschüler!']] }
  },
  // Eigene Sätze: id, Bausteine, Pinyin, Deutsch, Lektion
  sents: [
    ['s1',['我','叫','安娜'],'。','Wǒ jiào Ānnà.','Ich heiße Anna.',1],
    ['s2',['你','叫','什么','名字'],'？','Nǐ jiào shénme míngzi?','Wie heißt du?',1],
    ['s3',['认识','你','很','高兴'],'。','Rènshi nǐ hěn gāoxìng.','Schön, dich kennenzulernen.',1],
    ['s4',['我','很','高兴'],'。','Wǒ hěn gāoxìng.','Ich freue mich.',1],
    ['s5',['请问','你','叫','什么'],'？','Qǐngwèn, nǐ jiào shénme?','Darf ich fragen, wie du heißt?',1,'请问，你叫什么？'],
    ['s6',['我','姓','李'],'。','Wǒ xìng Lǐ.','Mein Familienname ist Li.',1],
    ['s7',['对不起','我','姓','李'],'。','Duìbuqǐ, wǒ xìng Lǐ.','Entschuldigung, mein Familienname ist Li.',1,'对不起，我姓李。'],
    ['s8',['你','姓','什么'],'？','Nǐ xìng shénme?','Wie ist dein Familienname?',2],
    ['s9',['我','是','安娜'],'。','Wǒ shì Ānnà.','Ich bin Anna.',2],
    ['s10',['我','叫','李明','你','呢'],'？','Wǒ jiào Lǐ Míng, nǐ ne?','Ich heiße Li Ming, und du?',2,'我叫李明，你呢？'],
    ['s11',['大家','好'],'！','Dàjiā hǎo!','Hallo zusammen!',2],
    ['s12',['你们','好'],'！','Nǐmen hǎo!','Hallo ihr!',2],
    ['s13',['王','先生','你好'],'！','Wáng xiānsheng, nǐ hǎo!','Guten Tag, Herr Wang!',3,'王先生，你好！'],
    ['s14',['李','老师','好'],'！','Lǐ lǎoshī hǎo!','Guten Tag, Frau Li! (zur Lehrerin)',3],
    ['s15',['你们','是','同学'],'。','Nǐmen shì tóngxué.','Ihr seid Mitschüler.',3],
    ['s16',['我','是','老师'],'。','Wǒ shì lǎoshī.','Ich bin Lehrer.',3]
  ],
  // Lücken: id, Satz mit _, Deutsch, Auswahl (erste ist richtig), Begründung, Lektion
  gaps: [
    ['g1','我_李。','Mein Familienname ist Li.',['姓','叫','很'],'姓 nennt den Familiennamen.',2],
    ['g2','我_李明。','Ich heiße Li Ming.',['叫','姓','很'],'Der ganze Name steht nach 叫.',2],
    ['g3','你叫_名字？','Wie heißt du?',['什么','呢','很'],'什么 fragt nach dem Namen und steht an seiner Stelle.',1],
    ['g4','我叫安娜，你_？','Ich heiße Anna, und du?',['呢','什么','好'],'呢 gibt die Frage zurück.',2],
    ['g5','认识你_高兴。','Schön, dich kennenzulernen.',['很','是','叫'],'Vor einem Eigenschaftswort steht meist 很, nicht 是.',1],
    ['g6','_，你叫什么名字？','Darf ich fragen, wie du heißt?',['请问','认识','名字'],'Mit 请问 leitest du eine höfliche Frage ein.',1],
    ['g7','我_老师。','Ich bin Lehrer.',['是','姓','很'],'是 sagt, wer oder was jemand ist.',3],
    ['g8','王_，你好！','Guten Tag, Herr Wang!',['先生','大家','名字'],'先生 ist „Herr“ und steht hinter dem Familiennamen.',3]
  ],
  // Auswahl: id, Frage, Antworten (erste ist richtig), Begründung, Lektion
  picks: [
    ['c1','Wie sagst du: „Mein Familienname ist Wang“?',['我姓王。','我姓是王。','我叫姓王。'],'Nach 姓 kommt der Familienname direkt, ohne 是.',2],
    ['c2','Jemand nennt seinen Namen und sagt dann 你呢？ Was will er wissen?',['Wie du heißt','Wie es dir geht','Ob du ihn kennst'],'呢 gibt die Frage von eben zurück.',2],
    ['c3','Wie sprichst du deine Lehrerin Frau Li an?',['李老师','老师李','小姐李'],'Erst der Familienname, dann der Titel.',3],
    ['c4','Was antwortest du auf 你叫什么名字？',['我叫安娜。','我很高兴。','你好！'],'Die Antwort hat dieselbe Reihenfolge wie die Frage.',1],
    ['c5','Du lernst jemanden neu kennen. Was passt?',['认识你很高兴。','对不起。','好久不见！'],'认识你很高兴 heißt „Schön, dich kennenzulernen“.',1],
    ['c6','Du hast jemanden mit dem falschen Namen angesprochen. Was sagst du?',['对不起！','你呢？','大家好！'],'对不起 ist die Entschuldigung.',1],
    ['c7','Wie begrüßt du eine ganze Gruppe?',['大家好！','我好！','你呢？'],'大家 heißt „alle“.',2]
  ],
  // Der Weg durch die Einheit
  sessions: [
    { id:'w1', les:1, kind:'words', title:'Wörter 1', sub:'你好 · 叫 · 名字', icon:'word', words:['你好','你','好','我','叫','什么','名字','请问'], sents:['s1','s2'] },
    { id:'w2', les:1, kind:'words', title:'Wörter 2', sub:'认识 · 高兴 · 姓', icon:'word', words:['请','问','呢','认识','很','高兴','小姐','对不起','姓'], sents:['s3','s6'] },
    { id:'d1', les:1, kind:'text', title:'Dialog', sub:'Mark trifft Wang Yu', icon:'ear', text:'t1' },
    { id:'g1', les:1, kind:'mix', title:'Begrüßen und Töne', sub:'早上好 · Töne hören', icon:'tone', phrases:['早上好','晚上好','好久不见'], tones:['你','好','我','叫','请','问','很','姓'], sents:['s4','s5','s7'], gaps:['g3','g5','g6'], picks:['c4','c5','c6'] },
    { id:'p1', les:2, kind:'pattern', title:'叫, 姓, 是', sub:'Satzmuster', icon:'puzzle', words:['中文','是','你们','大家'], patterns:['p1'], sents:['s8','s9','s11','s12'], gaps:['g1','g2'], picks:['c1','c7'] },
    { id:'p2', les:2, kind:'pattern', title:'Fragen und 呢', sub:'Satzmuster', icon:'puzzle', patterns:['p2','p3'], sents:['s2','s10','s5'], gaps:['g4'], picks:['c2'] },
    { id:'d2', les:2, kind:'text', title:'Lesetext', sub:'Drei stellen sich vor', icon:'ear', text:'t2' },
    { id:'w4', les:3, kind:'pattern', title:'Anrede', sub:'先生 · 老师 · 同学', icon:'word', words:['先生','女士','太太','同学','老师'], patterns:['p4'], sents:['s13','s14','s15','s16'], gaps:['g7','g8'], picks:['c3'] },
    { id:'wr', les:3, kind:'write', title:'Schreiben', sub:'你 好 姓 他 她 们', icon:'pen', chars:['你','好','姓','他','她','们'] },
    { id:'ap', les:3, kind:'apply', title:'Anwenden', sub:'Mix und Video', icon:'play' },
    { id:'ck', les:3, kind:'check', title:'Abschluss-Check', sub:'15 Aufgaben', icon:'star' }
  ],
  videos: [
    { id:'MNNIrDJyYto', title:'Wie Studierende an der Peking-Uni ihren chinesischen Namen finden', src:'YouTube · Peking University', lvl:'A2',
      ph:[['你叫什么名字？','Nǐ jiào shénme míngzi?','Wie heißt du?'],['我叫马克。','Wǒ jiào Mǎkè.','Ich heiße Mark.'],['我姓王。','Wǒ xìng Wáng.','Mein Familienname ist Wang.'],['中文名字','Zhōngwén míngzi','chinesischer Name']] },
    { id:'B1cT1anrl_E', start:64, end:103, title:'Die häufigsten chinesischen Familiennamen', src:'YouTube · Erklärvideo', lvl:'A1', ph:[] }
  ]
}];
