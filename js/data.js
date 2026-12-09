// ===== DỮ LIỆU TƯỚNG & TỘC/HỆ =====
const TRAITS = {
  "Vệ Thần": { type: "origin", tiers: [1] }, "Du Mục": { type: "origin", tiers: [1] },
  "Hỏa Tộc": { type: "origin", tiers: [1] }, "Đao Tộc": { type: "origin", tiers: [1] },
  "Bóng Tộc": { type: "origin", tiers: [2] }, "Băng Tộc": { type: "origin", tiers: [2] },
  "Thiên Tộc": { type: "origin", tiers: [2] }, "Long Tộc": { type: "origin", tiers: [2, 3] },
  "Hư Không": { type: "origin", tiers: [2, 4] }, "Hộ Vệ": { type: "class", tiers: [2, 3] },
  "Xạ Thủ": { type: "class", tiers: [2, 3] }, "Sát Thủ": { type: "class", tiers: [2, 3] },
  "Chiến Binh": { type: "class", tiers: [2, 3] }, "Pháp Sư": { type: "class", tiers: [2, 4] },
};
const TRAIT_BONUS_PER_TIER = 0.08;
const CHAMPIONS = [
  { id:"guard",name:"Lính Canh",cost:1,color:0x6699ff,traits:["Vệ Thần","Hộ Vệ"],hp:650,atk:50 },
  { id:"archer",name:"Cung Thủ",cost:1,color:0x66ff99,traits:["Du Mục","Xạ Thủ"],hp:500,atk:60 },
  { id:"fireMage",name:"Pháp Sư Lửa",cost:1,color:0xff6633,traits:["Hỏa Tộc","Pháp Sư"],hp:480,atk:70 },
  { id:"assassin",name:"Sát Thủ Bóng",cost:1,color:0x9933ff,traits:["Bóng Tộc","Sát Thủ"],hp:520,atk:65 },
  { id:"blade",name:"Kiếm Sĩ",cost:2,color:0xffcc00,traits:["Đao Tộc","Chiến Binh"],hp:750,atk:75 },
  { id:"frostArcher",name:"Xạ Thủ Băng",cost:2,color:0x33ccff,traits:["Băng Tộc","Xạ Thủ"],hp:600,atk:80 },
  { id:"frostMage",name:"Pháp Sư Băng",cost:2,color:0x3399ff,traits:["Băng Tộc","Pháp Sư"],hp:560,atk:90 },
  { id:"voidWalker",name:"Du Hành Giả",cost:2,color:0x6600cc,traits:["Hư Không","Sát Thủ"],hp:620,atk:85 },
  { id:"dragonWarrior",name:"Chiến Binh Rồng",cost:3,color:0xff3300,traits:["Long Tộc","Chiến Binh"],hp:900,atk:95 },
  { id:"voidMage",name:"Pháp Sư Vũ Trụ",cost:3,color:0x9900ff,traits:["Hư Không","Pháp Sư"],hp:700,atk:110 },
  { id:"celestialArcher",name:"Cung Thủ Thiên Thần",cost:3,color:0xffff66,traits:["Thiên Tộc","Xạ Thủ"],hp:750,atk:105 },
  { id:"shadowGuard",name:"Hộ Vệ Bóng Tối",cost:3,color:0x660066,traits:["Bóng Tộc","Hộ Vệ"],hp:950,atk:80 },
  { id:"dragonLord",name:"Dragon Lord",cost:4,color:0xcc0000,traits:["Long Tộc","Chiến Binh"],hp:1100,atk:130 },
  { id:"voidReaper",name:"Void Reaper",cost:4,color:0x330066,traits:["Hư Không","Sát Thủ"],hp:800,atk:150 },
  { id:"celestialMage",name:"Celestial Mage",cost:4,color:0xffff00,traits:["Thiên Tộc","Pháp Sư"],hp:850,atk:140 },
  { id:"cosmicTitan",name:"Cosmic Titan",cost:5,color:0x000033,traits:["Hư Không","Hộ Vệ"],hp:1400,atk:120 },
  { id:"ancientDragon",name:"Ancient Dragon",cost:5,color:0xff0000,traits:["Long Tộc","Pháp Sư"],hp:1200,atk:170 },
];
const SHOP_ODDS = [
  [1,0,0,0,0],[1,0,0,0,0],[0.75,0.25,0,0,0],[0.55,0.30,0.15,0,0],
  [0.45,0.33,0.20,0.02,0],[0.25,0.40,0.30,0.05,0],[0.19,0.30,0.35,0.14,0.02],
  [0.16,0.20,0.35,0.24,0.05],[0.10,0.15,0.30,0.30,0.15],
];
function champById(id) { return CHAMPIONS.find(c => c.id === id); }