
class BoardEntity {
  graphic = ""
  goal = false
  water = false
  blocked = false
  tile_has_space = false
  water_slot_idx = 0
  tile_space_idx = 0
}

class PieceEntity {
  graphic = ""
  floats = false
  pushable = false
  character = false
  enemy = false
  killable = false


  dead = false
  x = 0
  y = 0
}

function makeWater() {
  let ent = new BoardEntity()
  ent.water = true
  ent.graphic = "water"
  return ent
}

function makeFloor() {
  let ent = new BoardEntity()
  ent.graphic = "floor"
  return ent
}

function makeWall() {
  let ent = new BoardEntity()
  ent.blocked = true
  ent.graphic = "wall"
  return ent
}

function makeCharacter() {
  let ent = new PieceEntity()
  ent.character = true
  ent.killable = true
  ent.graphic = "player"
  return ent
}

function makeBox() {
  let ent = new PieceEntity()
  ent.pushable = true
  ent.floats = true
  ent.graphic = "box"
  return ent
}

function makeExitPoint() {
  let ent = new BoardEntity()
  ent.goal = true
  ent.graphic = "exit"
  return ent
}

function makeGate() {
  let ent = new BoardEntity()
  ent.blocked = true
  ent.graphic = "gate"
  return ent
}

function makeGoblin() {
  let ent = new PieceEntity()
  ent.pushable = true
  ent.enemy = true
  ent.killable = true
  ent.graphic = "goblin"
  return ent
}


class LevelState {
  map
  won = false
  block_input = false
  history = []
  pieces = []
  board
  // quickly get the characters location since there should only be one
  nil_piece = 0
  character = -1
  exit_pos
  gate_pos
  has_gate = false
  goblins_dead = false
  gate = -1

  constructor(map) {
    this.board = new LevelMap()
    this.map = map
    this.board.xLen = map.xLen
    this.board.yLen = map.yLen
	this.has_gate = false
    let square = null
    let piece
    this.pieces.push(new PieceEntity()) // nil value
    let hasExit = false
    for(let i=0; i<map.yLen; i++) {
      for (let j=0; j<map.xLen; j++) {
        const pos = i*map.xLen + j
        switch (map.buf[pos]) {
          case MAP_TOK.WATER:
            square = makeWater()
            break
          case MAP_TOK.FLOOR:
            square = makeFloor()
            break
          case MAP_TOK.WALL:
            square = makeWall()
            break
          case MAP_TOK.GOBLIN:
            square = makeFloor()
            let gobby = makeGoblin()
            gobby.x = j
            gobby.y = i
            piece = this.pieces.push(gobby) - 1
            square.tile_space_idx = piece
            break
          case MAP_TOK.SPAWN:
            square = makeFloor()
            let character = makeCharacter()
            character.x = j
            character.y = i
            piece = this.pieces.push(character) - 1
            // I'm putting pieces on the board object now to ease my sanity and make lookups simpler
            square.tile_space_idx = piece
            if (this.character != -1) {
              console.log("SHIT")
              return
            }
            this.character = piece
            break
          case MAP_TOK.BOX:
            square = makeFloor()
            let box = makeBox()
            box.x = j
            box.y = i
            piece = this.pieces.push(box) - 1
            square.tile_space_idx = piece
            break
          case MAP_TOK.EXIT:
            square = makeExitPoint()
			this.exit_pos = {x: j, y: i}
            hasExit = true
            break
          case MAP_TOK.GATE:
            square = makeGate()
			this.gate_pos = {x: j, y: i}
			this.has_gate = true 
            if (this.gate != -1) {
              console.log("SHIT?")
              return
            }
            this.gate = square
            break
        }
        this.board.buf[pos] = square
      }
    }
    if (this.character == -1 || !hasExit) {
      console.log("SHITX2")
    }
  }
}

class Input {
  buf = []
  size
  front = -1
  rear = -1

  constructor(bufSize = 3) {
    this.size = bufSize
    
  }

  isEmpty() {
    return this.front == -1
  }

  isFull() {
    return (this.rear+1)%this.size == this.front
  }
  
  putInput(e) {
    if (this.isFull())
      return
    if (this.front == -1) 
      this.front = 0
    this.rear = (this.rear+1)%this.size
    this.buf[this.rear] = e
  }
  
  getInput() {
    if(this.isEmpty()) {
      return null
    } else {
      let e = this.buf[this.front]
      if (this.front == this.rear) {
        this.front = -1
        this.rear = -1
      } else {
        this.front = (this.front + 1)%this.size
      }
      return e
    }
  }
}

function loadObjects(ls, loadObject) {
  // skip the nil value
  for (let i=1; i<ls.pieces.length; i++) {
    p = ls.pieces[i]
    loadObject(p)
  }
}

function checkDeath(ls, piece_idx, other_idx) {
  let has_died = false
  const ps = ls.pieces[piece_idx]
  const ot = ls.pieces[other_idx]
  if (ps.dead || ot.dead) {
    return false
  }
  if (ps.killable && ot.enemy) { // the dead can't kill
    has_died = true
  }
  return has_died
}

class DeathList {
  moved_p = false
  other_ps = []
}

// returns a list of tile positions with a dead enemy
function checkDeathAround(ls, piece_idx, pos_x, pos_y) {
  const ps = ls.pieces[piece_idx]
  deaths = new DeathList()
  checkTile = (n_x, n_y) => {
    if (n_y < 0 || n_y >= ls.board.yLen || n_x < 0 || n_x >= ls.board.xLen)
      return
    if (ps.x == n_x && ps.y == n_y)
      return
    const ot = ls.board.getSquare(n_x, n_y).tile_space_idx
    if (checkDeath(ls, piece_idx, ot))
      deaths.moved_p = true
    if (checkDeath(ls, ot, piece_idx))
      deaths.other_ps.push(ot)
  }
  let x = pos_x
  let y = pos_y
  checkTile(x-1,y)
  checkTile(x+1,y)
  checkTile(x,y-1)
  checkTile(x,y+1)
  return deaths
}

function updatePieceLocation(ls, piece_idx, x_pos, y_pos, animatorFunc, intoWater = false) {
  let ps = ls.pieces[piece_idx]
  let move_list = ls.history[ls.history.length-1]

  const old_tile = ls.board.getSquare(ps.x, ps.y)
  const new_tile = ls.board.getSquare(x_pos, y_pos)
  // handle enemys
  const deaths = checkDeathAround(ls, piece_idx, x_pos, y_pos)
  if (deaths.moved_p) { 
    ps.dead = true
  }
  for (let i=0; i<deaths.other_ps.length; i++) {
    let ot = ls.pieces[deaths.other_ps[i]]
    ot.dead = true
    let ot_sq = ls.board.getSquare(ot.x, ot.y)
    ot_sq.tile_space_idx = ls.nil_piece
    animatorFunc(ls, deaths.other_ps[i], ot.x, ot.y)
    let ot_entry = new HistoryEntry()
    ot_entry.entity = deaths.other_ps[i]
    ot_entry.killed = true
    ot_entry.old_pos_x = ot.x
    ot_entry.old_pos_y = ot.y
    move_list.push(ot_entry)
  }
  animatorFunc(ls, piece_idx, x_pos, y_pos)
  if (ps.dead) { // if it's dead don't add it to the tile
  } else if (intoWater) {
    new_tile.water_slot_idx = piece_idx
  } else {
    new_tile.tile_space_idx = piece_idx
  }

  let entry = new HistoryEntry()
  entry.entity = piece_idx
  entry.in_water = intoWater
  entry.killed = deaths.moved_p
  entry.old_pos_x = ps.x
  entry.old_pos_y = ps.y
  move_list.push(entry)


  old_tile.tile_space_idx = ls.nil_piece
  ps.x = x_pos
  ps.y = y_pos
}

function moveIntoWater(ls, piece_idx, new_x, new_y, animatorFunc) {
  updatePieceLocation(ls, piece_idx, new_x, new_y, animatorFunc, true)
}

function drownPiece(ls, piece_idx, new_x, new_y, animatorFunc) {
  const ps = ls.pieces[piece_idx]

  // record it so rewind can bring the piece back
  const entry = new HistoryEntry()
  entry.entity = piece_idx
  entry.killed = true
  entry.old_pos_x = ps.x
  entry.old_pos_y = ps.y
  ls.history[ls.history.length-1].push(entry)

  // remove it from the board, and don't put it in the water slot
  ls.board.getSquare(ps.x, ps.y).tile_space_idx = ls.nil_piece
  ps.dead = true
  animatorFunc(ls, piece_idx, new_x, new_y)
  ps.x = new_x
  ps.y = new_y
}

function movePiece(ls, piece_idx, x_diff, y_diff, animatorFunc) {
  let ch = ls.pieces[piece_idx]
  const new_x = ch.x + x_diff
  const new_y = ch.y + y_diff
  if (new_y < 0 || new_y >= ls.board.yLen || new_x < 0 || new_x >= ls.board.xLen)
    return false
  const new_tile = ls.board.getSquare(new_x, new_y)
  if (!ch.character && !ch.pushable)
    return false
  // can't go through walls
  if (new_tile.blocked) {
    return false
  }
  if (new_tile.water) {
    if (!ch.character) {
      if (new_tile.water_slot_idx == ls.nil_piece) { 
		if (ch.floats) {
			moveIntoWater(ls, piece_idx, new_x, new_y, animatorFunc)
		}
		else {
			drownPiece(ls, piece_idx, new_x, new_y, animatorFunc)
		}

        return true
      }
    } 
    const water_ps = ls.pieces[new_tile.water_slot_idx]
    // if there is nothing on the water that floats we can't walk on it
    if (!water_ps.floats) {
      return false
    }
  }
  // standard move

  // check to see if something is on new_tile
  let movable = true
  if (new_tile.tile_space_idx != ls.nil_piece) {
    movable = movePiece(ls, new_tile.tile_space_idx, x_diff, y_diff, animatorFunc)
  }
  if (!movable) {
    return false
  }
  updatePieceLocation(ls, piece_idx, new_x, new_y, animatorFunc)
  return true
}

function updateAttributes(ls) {
  for (let i=0; i<ls.pieces.length; i++) {
    let pc = ls.pieces[i]
    let sq = ls.board.getSquare(pc.x, pc.y)
    // floatables should die in the water and become walkable
    if (pc.floats && sq.water && !sq.walkable) {
      sq.walkable = true
      pc.dead = true
    }
  }
}

const MOVE_TYPE = Object.freeze({
  REWIND : 0,
  PLAYER : 1,
})

class Move {
  type
  x = 0
  y = 0
}

class HistoryEntry {
  entity
  in_water = false
  killed = false
  old_pos_x
  old_pos_y
}

function applyHistoryEntry(ls, entry, undoAnimatorFunc) {
  let ps = ls.pieces[entry.entity]
  let sq = ls.board.getSquare(ps.x, ps.y)
  if (entry.killed) {
    ps.dead = false
  }
  if (entry.in_water) {
    sq.water_slot_idx = ls.nil_piece
  } else {
    sq.tile_space_idx = ls.nil_piece
  }
  sq = ls.board.getSquare(entry.old_pos_x, entry.old_pos_y)
  sq.tile_space_idx = entry.entity
  undoAnimatorFunc(ls, entry.entity, entry.old_pos_x, entry.old_pos_y)
  ps.x = entry.old_pos_x
  ps.y = entry.old_pos_y
}

function goblinsRemaining(ls) {
  return ls.pieces.filter(p => p.enemy && !p.dead).length
}

function allGoblinsDead(ls) {
  return goblinsRemaining(ls) === 0
}

function updateGateState(ls) {
  if (!ls.has_gate) return   // level has no door

  ls.goblins_dead = allGoblinsDead(ls)
  ls.gate.blocked = !ls.goblins_dead
}

function updateState(ls, getMoveFunc, animatorFunc, undoAnimatorFunc) {

  if (ls.block_input) { return; }
  // get player move
  const move = getMoveFunc();
  // if there's no new move, no need to do any work
  if (move == null || ls.won) 
    return
  // make a new history entry
  // apply move to character
  if (move.type == MOVE_TYPE.REWIND) {
    if (ls.history.length == 0) {
      return
    }
    let move_list = ls.history.pop()
    while(move_list.length > 0) {
      let move = move_list.pop()
      applyHistoryEntry(ls, move, undoAnimatorFunc)
    }
  } else if (move.type == MOVE_TYPE.PLAYER) {
    ls.history.push([])
    let pc = ls.pieces[ls.character]
    if (!pc.dead) {
      movePiece(ls, ls.character, move.x, move.y, animatorFunc)
      let sq = ls.board.getSquare(pc.x, pc.y)
      if (pc.character && sq.goal) {
        ls.won = true
        ls.block_input = true
      }
    }
    if (ls.history[ls.history.length-1].length == 0) {
      ls.history.pop()
    }
  }

  updateGateState(ls);
}

function hasWon(ls) {
  return ls.won
}
