// スコア計算のヘルパー関数

// スコア差分によるスタイル取得
export const getScoreStyle = (score, par) => {
  if (!score || !par) return null;
  
  const diff = score - par;
  if (diff <= -2) return 'eagle';
  if (diff === -1) return 'birdie';
  if (diff === 0) return 'par';
  if (diff === 1) return 'bogey';
  if (diff === 2) return 'doubleBogey';
  return 'tripleBogey';
};

// 総合スコア計算
export const calculateTotalScore = (scores, holeData, playerIndex = 0) => {
  let total = 0;
  let parTotal = 0;
  let holesPlayed = 0;
  
  for (let h = 1; h <= 18; h++) {
    const score = scores[`${h}-${playerIndex}`]?.score;
    if (score) {
      total += score;
      parTotal += holeData[h]?.par || 4;
      holesPlayed++;
    }
  }
  
  return { 
    total, 
    parTotal, 
    diff: total - parTotal,
    holesPlayed 
  };
};

// OUT（前半9ホール）のスコア計算
export const calculateOutScore = (scores, holeData, playerIndex = 0, startHole = 1) => {
  let total = 0;
  let parTotal = 0;
  let puttsTotal = 0;
  
  // startHoleが10以上の場合、10-18がOUT（前半）
  // それ以外は1-9がOUT（前半）
  const startH = startHole >= 10 ? 10 : 1;
  const endH = startHole >= 10 ? 18 : 9;
  
  for (let h = startH; h <= endH; h++) {
    const scoreData = scores[`${h}-${playerIndex}`];
    if (scoreData?.score) {
      total += scoreData.score;
      parTotal += holeData[h]?.par || 4;
      puttsTotal += scoreData.putts || 0;
    }
  }
  
  return { total, parTotal, puttsTotal };
};

// IN（後半9ホール）のスコア計算
export const calculateInScore = (scores, holeData, playerIndex = 0, startHole = 1) => {
  let total = 0;
  let parTotal = 0;
  let puttsTotal = 0;
  
  // startHoleが10以上の場合、1-9がIN（後半）
  // それ以外は10-18がIN（後半）
  const startH = startHole >= 10 ? 1 : 10;
  const endH = startHole >= 10 ? 9 : 18;
  
  for (let h = startH; h <= endH; h++) {
    const scoreData = scores[`${h}-${playerIndex}`];
    if (scoreData?.score) {
      total += scoreData.score;
      parTotal += holeData[h]?.par || 4;
      puttsTotal += scoreData.putts || 0;
    }
  }
  
  return { total, parTotal, puttsTotal };
};

// ラウンド統計の計算
export const calculateRoundStats = (scores, holeData, playerIndex = 0) => {
  let eagles = 0;
  let birdies = 0;
  let pars = 0;
  let bogeys = 0;
  let doubleBogeys = 0;
  let others = 0;
  let totalOB = 0;
  let fairwayHits = 0;
  let fairwayAttempts = 0;
  let totalPutts = 0;
  let holesWithPutts = 0;
  
  for (let h = 1; h <= 18; h++) {
    const scoreData = scores[`${h}-${playerIndex}`];
    if (scoreData?.score) {
      const par = holeData[h]?.par || 4;
      const diff = scoreData.score - par;
      
      if (diff <= -2) eagles++;
      else if (diff === -1) birdies++;
      else if (diff === 0) pars++;
      else if (diff === 1) bogeys++;
      else if (diff === 2) doubleBogeys++;
      else others++;
      
      if (scoreData.ob) totalOB++;
      
      // ディスクゴルフでは全ホールでフェアウェイキープを集計
      fairwayAttempts++;
      if (scoreData.fairway) fairwayHits++;
      
      if (scoreData.putts) {
        totalPutts += scoreData.putts;
        holesWithPutts++;
      }
    }
  }
  
  return {
    eagles,
    birdies,
    pars,
    bogeys,
    doubleBogeys,
    others,
    totalOB,
    fairwayHits,
    fairwayAttempts,
    fairwayPercentage: fairwayAttempts > 0 ? Math.round((fairwayHits / fairwayAttempts) * 100) : 0,
    totalPutts,
    averagePutts: holesWithPutts > 0 ? (totalPutts / holesWithPutts).toFixed(1) : 0
  };
};

// 未入力ホールのチェック
export const checkMissingHoles = (scores, players) => {
  const missingHoles = [];
  
  for (let h = 1; h <= 18; h++) {
    for (let p = 0; p < players.length; p++) {
      if (!scores[`${h}-${p}`]?.score) {
        if (!missingHoles.includes(h)) {
          missingHoles.push(h);
        }
      }
    }
  }
  
  return missingHoles;
};

// オナー（打順）計算
export const calculateHonorOrder = (scores, holeData, currentHole, playerCount, startHole = 1) => {
  // 最初のホール（スタートホール）の場合は空配列を返す
  if (currentHole === startHole) {
    return [];
  }
  
  // 前のホールを計算
  let previousHole = currentHole - 1;
  if (currentHole === 1 && startHole === 10) {
    // ホール1で、スタートが10の場合、前のホールは18
    previousHole = 18;
  }
  
  // 各プレイヤーのスコア情報を収集
  const playerScores = [];
  for (let p = 0; p < playerCount; p++) {
    const previousScore = scores[`${previousHole}-${p}`]?.score;
    
    // 前ホールのスコアがない場合はスキップ
    if (!previousScore) {
      continue;
    }
    
    // グロストータルを計算
    const totalScore = calculateTotalScore(scores, holeData, p);
    
    playerScores.push({
      playerIndex: p,
      previousHoleScore: previousScore,
      grossTotal: totalScore.total || 0,
      registrationOrder: p // 登録順
    });
  }
  
  // スコアがない場合は空配列を返す
  if (playerScores.length === 0) {
    return [];
  }
  
  // ソート: 前ホールのスコア昇順 → グロストータル昇順 → 登録順
  playerScores.sort((a, b) => {
    // 前ホールのスコアで比較
    if (a.previousHoleScore !== b.previousHoleScore) {
      return a.previousHoleScore - b.previousHoleScore;
    }
    // グロストータルで比較
    if (a.grossTotal !== b.grossTotal) {
      return a.grossTotal - b.grossTotal;
    }
    // 登録順で比較
    return a.registrationOrder - b.registrationOrder;
  });
  
  // プレイヤーインデックスを打順順に返す
  return playerScores.map(ps => ps.playerIndex);
};