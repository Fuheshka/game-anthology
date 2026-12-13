export const panelStyle=`
.drunk-crew .world,.drunk-crew .flight-hud,.drunk-crew .crew-panel{position:absolute;inset:0;width:100%;height:100%}
.drunk-crew .world{pointer-events:none}
.drunk-crew .crew-panel{pointer-events:none;font:550 1.5cqw/1.32 system-ui;color:#eef6ff}
.drunk-crew .crew-panel *{box-sizing:border-box}
.drunk-crew .crew-panel button{pointer-events:auto;cursor:pointer;position:static;display:flex;justify-content:center;align-items:center;color:#f3f7ff;background:#17294a;border:1px solid #6e8fc65e;font:700 1.48cqw system-ui;height:auto;box-shadow:none;border-radius:.8cqw;padding:.7cqw 1.25cqw;gap:.6cqw;margin:0}
.drunk-crew .crew-panel button:hover{background:#25466d;border-color:#55e8ef}
.drunk-crew .top-actions{position:absolute;right:3.2%;top:4%;display:flex;gap:.6cqw}
.drunk-crew .top-actions button{font-size:1.23cqw;background:#091328db}
.drunk-crew .mission{position:absolute;left:5%;top:40.5%;display:flex;gap:.6cqw}
.drunk-crew .mission button{background:#132543;height:4.5cqw}
.drunk-crew .mission .arrow{font-size:3cqw;width:4.5cqw;color:#6ef6fc;padding:0}
.drunk-crew .mission .mode{font-size:1.9cqw;width:30cqw;justify-content:space-between;padding:0 1.6cqw}
.drunk-crew .crew-panel small{font-size:1.3cqw;color:#85e6ed}
.drunk-crew .goal{position:absolute;left:5%;top:50%;font-size:1.57cqw;font-weight:600}
.drunk-crew .manifest{position:absolute;left:30%;top:56.5%;color:#c4dcfa;font-size:1.25cqw;line-height:1.5}
.drunk-crew .slots,.drunk-crew .report{position:absolute;inset:67.5% 3.125% 3.75%;display:grid;grid-template-columns:repeat(3,1fr);gap:1.64cqw}
.drunk-crew .slots button{background:transparent;border:2px solid transparent;align-items:flex-start;justify-content:flex-end;padding:2.3cqw 1.2cqw}
.drunk-crew .slots button:not(:disabled):hover{background:#4ccfff0d;border-color:#57dae5}
.drunk-crew .slots button:disabled{cursor:default}
.drunk-crew .slots button span{border-radius:2cqw;background:#2c4367;font-size:1.45cqw;padding:.28cqw .86cqw}
.drunk-crew .slots button.bot span{background:#60e7e6;color:#051934}
.drunk-crew .sheet{position:absolute;inset:0;background:#080f23ed;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:1.4cqw;padding:4cqw}
.drunk-crew .sheet h2,.drunk-crew .sheet h3,.drunk-crew .sheet p{margin:0}
.drunk-crew .sheet h2{font:900 3.4cqw system-ui;color:#ffcf57}
.drunk-crew .sheet h3{font:800 1.8cqw system-ui;color:#64e5ee}
.drunk-crew .sheet .bright{background:#ffcf57;color:#111b36;font-size:1.8cqw;padding:1cqw 2.6cqw}
.drunk-crew .manual,.drunk-crew .upgrades{display:grid;grid-template-columns:repeat(3,1fr);gap:1.3cqw;width:100%;text-align:left}
.drunk-crew .manual p,.drunk-crew .report div,.drunk-crew .upgrades button{background:#19294a;color:#d6e5f8;padding:1.8cqw;border-radius:1.2cqw;line-height:1.5}
.drunk-crew .sheet b,.drunk-crew .report b{display:block;color:#65ede8;font-size:1.8cqw;margin-bottom:.5cqw}
.drunk-crew .upgrades button{white-space:normal;flex-direction:column;text-align:left;align-items:start;min-height:15cqw;justify-content:flex-start}
.drunk-crew .awards{display:flex;gap:1cqw;color:#8c9fbf;font-size:1.35cqw}
.drunk-crew .earned,.drunk-crew .ribbons{color:#ffcf57}
.drunk-crew .crew-panel>.home,.drunk-crew .crew-panel>.help{position:absolute;left:3%;top:4%}
.drunk-crew .crew-panel>.help{left:auto;right:3%}
.drunk-crew .paused-info,.drunk-crew .ribbons{position:absolute;top:58.2%;text-align:center;width:100%}
.drunk-crew .report div{font-size:1.62cqw;line-height:1.6}
.drunk-crew button[hidden]{display:none}
`;
