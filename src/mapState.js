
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

function makeGoblin() {
  let ent = new PieceEntity()
  ent.pushable = true
  return ent
}


class HistoryEntry {
  entity
  pos
}


class LevelState {
  map
  won = false
  history = []
  pieces = []
  board
  // quickly get the characters location since there should only be one
  nil_piece = 0
  character = -1

  constructor(map) {
    this.board = new LevelMap()
    this.map = map
    this.board.xLen = map.xLen
    this.board.yLen = map.yLen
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
            hasExit = true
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

function updatePieceLocation(ls, piece_idx, x_pos, y_pos, intoWater = false) {
  let ps = ls.pieces[piece_idx]
  const old_tile = ls.board.getSquare(ps.x, ps.y)
  const new_tile = ls.board.getSquare(x_pos, y_pos)
  if (intoWater) {
    new_tile.water_slot_idx = piece_idx
  } else {
    new_tile.tile_space_idx = piece_idx
  }
  old_tile.tile_space_idx = ls.nil_piece
  ps.x = x_pos
  ps.y = y_pos
}

function moveIntoWater(ls, piece_idx, new_x, new_y, animatorFunc) {
  animatorFunc(ls, piece_idx, new_x, new_y)
  updatePieceLocation(ls, piece_idx, new_x, new_y, true)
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
  if (ch.dead) {
    return false
  }
  // can't go through walls
  if (new_tile.blocked) {
    return false
  }
  if (new_tile.water) {
    if (!ch.character) {
      if (new_tile.water_slot_idx == ls.nil_piece) { 
        moveIntoWater(ls, piece_idx, new_x, new_y, animatorFunc)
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
  animatorFunc(ls, piece_idx, new_x, new_y)
  updatePieceLocation(ls, piece_idx, new_x, new_y)
  return true
}

function movePiece2(ls, piece_idx, x_diff, y_diff, animatorFunc) {
  const new_y = ch.y + y_diff
  if (new_y < 0 || new_y >= ls.board.yLen || new_x < 0 || new_x >= ls.board.xLen)
    return false
  let walkable = true
  const new_tile = ls.board.getSquare(new_x, new_y)

  // check if we can even move onto the tile
  if (!new_tile.walkable) {
    if (new_tile.water && ch.floats) {
    } else {
      return false
    }
  }
  // check if there is something else on the tile
  for (let i=0; i<ls.pieces.length; i++) {
    const piece = ls.pieces[i]
    if (piece.dead) { // dead objects can be ignored
      continue
    }
    if (piece.x == new_x && piece.y == new_y) {
      if (!piece.pushable) {
        return false
      }
      walkable = movePiece(ls, i, x_diff, y_diff, animatorFunc)
    }
  }
  if (!walkable) {
    return false
  }
  // run animation
  animatorFunc(ls, piece_idx, new_x, new_y)
  // update state
  ch.x += x_diff
  ch.y += y_diff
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
    if (pc.character && sq.goal) {
      ls.won = true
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

function updateState(ls, getMoveFunc, animatorFunc) {
  // get player move
  const move = getMoveFunc();
  // if there's no new move, no need to do any work
  if (move == null || ls.won) 
    return
  // apply move to character
  if (move.type == MOVE_TYPE.REWIND) {
  } else if (move.type == MOVE_TYPE.PLAYER) {
    movePiece(ls, ls.character, move.x, move.y, animatorFunc)
    // updateAttributes(ls)
  }
}

function hasWon(ls) {
  return ls.won
}
