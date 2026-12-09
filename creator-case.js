(function(){
  'use strict';
  var body=document.getElementById('creator-archive-rows');
  var filters=document.querySelector('.creator-filters');
  if(!body||!filters)return;
  var rows=Array.prototype.slice.call(body.querySelectorAll('tr'));
  var season=document.getElementById('creator-season');
  var search=document.getElementById('creator-search');
  var summary=document.getElementById('creator-filter-summary');
  function update(){
    var query=search.value.trim().toLocaleLowerCase('en');
    var shown=0,covered=0,total=0,creators=new Set();
    rows.forEach(function(row){
      var matches=(season.value==='all'||row.dataset.season===season.value)&&(!query||(row.textContent+' '+row.dataset.creators).toLocaleLowerCase('en').indexOf(query)!==-1);
      row.hidden=!matches;
      if(!matches)return;
      shown++;
      row.dataset.creators.split('|').filter(Boolean).forEach(function(c){creators.add(c)});
      if(row.dataset.views!==''){covered++;total+=Number(row.dataset.views)}
    });
    var value=covered?'approximately '+(total/1000000).toLocaleString('en-GB',{maximumFractionDigits:2})+'M views':'no view counters available';
    summary.textContent=shown+(shown===1?' Reel · ':' Reels · ')+creators.size+(creators.size===1?' creator profile · ':' creator profiles · ')+covered+(covered===1?' visible counter · ':' visible counters · ')+value+(covered<shown?' · partial total':'');
  }
  filters.hidden=false;
  season.addEventListener('change',update);
  search.addEventListener('input',update);
  update();
})();
