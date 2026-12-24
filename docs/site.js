'use strict';
/* name, what it is, one fact from its README, language, version, extra link, own address */
const SITE={url:'https://github.com/BoringQuantSystems/',
 flat:['nanobook','proofs','nanobook-python','nanobook-rebalancer','nanobook-broker'],turn:{'nanobook-python':-.5,'nanobook':.35},pit:{'nanobook':.42,'proofs':.16,'nanobook-python':.3},
 groups:[['nanobook, the part that must be exact',[
  ['nanobook','the order book and the portfolio','Same orders in, same trades out','Rust','','https://docs.rs/nanobook'],
  ['proofs','eleven matching rules, proved in Lean','On a model that is tested against the Rust code','Lean','','','https://github.com/BoringQuantSystems/nanobook/tree/main/verification/lean'],
  ['nanobook-python','target weights in, holdings and returns out','Backtests with costs and stops','Python','','','https://github.com/BoringQuantSystems/nanobook/tree/main/python'],
  ['nanobook-risk','checks an order before it leaves','Position size, leverage, short exposure','Rust','','','https://github.com/BoringQuantSystems/nanobook/tree/main/risk'],
  ['nanobook-broker','one interface for two venues','Interactive Brokers and Binance','Rust','','','https://github.com/BoringQuantSystems/nanobook/tree/main/broker'],
  ['nanobook-rebalancer','from target weights to real orders','Dry run, confirmation, audit log','Rust','','','https://github.com/BoringQuantSystems/nanobook/tree/main/rebalancer']]]]};
