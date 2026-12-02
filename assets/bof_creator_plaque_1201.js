const BOF_PLAQUE_COPY={"es-419":"UN JUEGO DE","fr":"UN JEU DE","de":"EIN SPIEL VON","it":"UN GIOCO DI","pt-BR":"UM JOGO DE","nl":"EEN SPEL VAN","pl":"GRA AUTORSTWA","ru":"ИГРА ОТ","uk":"ГРА ВІД","cs":"HRU VYTVOŘIL","sk":"HRU VYTVORIL","hu":"A JÁTÉK KÉSZÍTŐJE","ro":"UN JOC DE","tr":"OYUNUN YAPIMCISI","el":"ΕΝΑ ΠΑΙΧΝΙΔΙ ΤΟΥ","sv":"ETT SPEL AV","da":"ET SPIL AF","nb":"ET SPILL AV","fi":"PELIN TEKIJÄ","ja":"ゲーム制作","ko":"게임 제작","zh-Hans":"游戏制作","zh-Hant":"遊戲製作","ar":"لعبة من صنع","he":"משחק מאת","th":"เกมโดย","vi":"TRÒ CHƠI CỦA","id":"GAME KARYA","hi":"गेम निर्माता"};
'use strict';

const BOF_CREDIT_PLAQUE=document.querySelector('#credit-right img');
const BOF_CREDIT_ORIGINAL=BOF_CREDIT_PLAQUE?.getAttribute('src');
const BOF_CREDIT_ALT=BOF_CREDIT_PLAQUE?.getAttribute('alt');

function bofApplyCreditPlaque(pack){
 if(!BOF_CREDIT_PLAQUE||!BOF_CREDIT_ORIGINAL)return;
 const byline=BOF_PLAQUE_COPY[pack.id];
 BOF_CREDIT_PLAQUE.src=byline?`assets/game/shared/ui/localization/bylines/${pack.id}.webp`:BOF_CREDIT_ORIGINAL;
 BOF_CREDIT_PLAQUE.alt=byline?`${byline} Mike “Forgemaster” Cole`:BOF_CREDIT_ALT;
}

const bofCreditSet=bofLocaleSet;
bofLocaleSet=function(pack,save){
 bofCreditSet.call(this,pack,save);
 bofApplyCreditPlaque(pack);
};
bofApplyCreditPlaque(BOF_LANGUAGE.pack);
