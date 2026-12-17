// Dati finti: servono solo a vedere l'app con contenuti credibili (nomi lunghi, molte schede, valori mancanti).
window.DATA={
  pc:'DESKTOP-VARCO',
  workspaces:[{id:'p',name:'Personale',color:'#7c6cff'},{id:'l',name:'Lavoro',color:'#3cc46e'},{id:'g',name:'Gaming',color:'#ff8a3d'}],
  tabs:[
    {id:'t1',ws:'p',title:'Giro dei laghi in due giorni: tappe, rifugi e cosa portare',host:'sentieridicasa.it',page:true},
    {id:'t2',ws:'p',title:'Orari dei treni regionali',host:'orari-treni.it'},
    {id:'t3',ws:'p',title:'Pane fatto in casa, la ricetta base',host:'cucinasemplice.it'},
    {id:'t4',ws:'p',title:'Home',home:true},
    {id:'t5',ws:'l',title:'Preventivo ristrutturazione, versione 3 corretta dopo la telefonata di giovedì',host:'documenti.studio-verdi.it'},
    {id:'t6',ws:'l',title:'Calendario condiviso',host:'calendario.studio-verdi.it'},
    {id:'t7',ws:'g',title:'Mappa completa dei dungeon',host:'wikidungeon.net'}],
  bookmarks:[
    {title:'Posta',host:'posta.example'},{title:'Meteo',host:'meteo.example'},{title:'Sentieri',host:'sentieridicasa.it'},{title:'Cucina',host:'cucinasemplice.it'},
    {title:'Notizie',host:'giornale.example'},{title:'Wiki dungeon',host:'wikidungeon.net'},{title:'Documenti',host:'documenti.studio-verdi.it'},{title:'192.168.1.20:3000',host:'192.168.1.20:3000'}],
  history:[
    {d:'Oggi',title:'Giro dei laghi in due giorni: tappe, rifugi e cosa portare',host:'sentieridicasa.it',t:'09:12'},
    {d:'Oggi',title:'Orari dei treni regionali',host:'orari-treni.it',t:'08:47'},
    {d:'Ieri',title:'Pane fatto in casa, la ricetta base',host:'cucinasemplice.it',t:'21:30'},
    {d:'Ieri',title:'Rifugio Lago Scuro: prezzi e prenotazioni',host:'rifugiolagoscuro.it',t:'20:05'},
    {d:'Ieri',title:'',host:'192.168.1.20:3000',t:'18:22'},
    {d:'Lunedì 14 dicembre',title:'Scarponi da trekking: guida alle misure',host:'montagnafacile.it',t:'13:40'}],
  onPc:[
    {ws:'Lavoro',color:'#3cc46e',tabs:[{title:'Preventivo ristrutturazione, versione 3',host:'documenti.studio-verdi.it',active:true},{title:'Listino materiali 2027',host:'forniture-edili.it'}]},
    {ws:'Personale',color:'#7c6cff',tabs:[{title:'Rifugio Lago Scuro: prezzi e prenotazioni',host:'rifugiolagoscuro.it'},{title:'Come scegliere uno zaino',host:'montagnafacile.it'}]}],
  many:['Confronto tra zaini da 40 litri','Previsioni per il fine settimana','Come si legge una mappa','Biglietti','Ricevuta 2026/1184','Noleggio ciaspole','Traduzione di «trailhead»','Forum: scarponi bagnati, come asciugarli','Funivia: orari invernali','Lista della spesa','Guida alle batterie','Rete sentieri (PDF, 48 MB)']
};
