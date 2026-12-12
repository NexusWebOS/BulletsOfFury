from harness import Game, J
g = Game(8)
g.ev("()=>{v18Enter(B,2,6);v18Fight(B);B._r30.mode='fight';B.enter=false;BOFCinematicDirector.cancel();}")
J(g.tick(5, "[state,B._r30.mode,B._r30.v18.form,!!B._r30.v18.attack,+B.x.toFixed(1),B._r30.v18.brainAge.toFixed(2)]"))
g.ev("()=>{const N=B._r30.v18;N.attack=null;B._r30.attack=null;nb23Start(B,'eyeExpansion');}")
J(g.tick(40, "(()=>{const P=B._r30.v18.attack;return [state,P&&+P.t.toFixed(2),P&&P._s8,+B.x.toFixed(1),S8C10.lastPass]})()")[::5])
J(g.errors[:5])
g.close()
