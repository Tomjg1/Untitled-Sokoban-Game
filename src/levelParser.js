
const MAP_TOK = Object.freeze({
  WATER  : '.',
  FLOOR  : '#',
  WALL   : '~',
  SPAWN  : 'S',
  BOX    : 'B',
  EXIT   : 'E',
  GOBLIN : 'G',
})

class LevelMap {
  xLen
  yLen
  buf
  constructor() {
    this.xLen = 0
    this.yLen = 0
    this.buf  = []
  }
  getSquare(x, y) {
    if (x >= this.xLen && x < 0) throw "x is out of bounds"
    if (y >= this.yLen && y < 0) throw "y is out of bounds"
    return this.buf[y * this.xLen + x]
  }
  get length () {
    return buf.length
  }

  log () {
    console.log("map: ")
    for (let i=0; i < this.yLen; i++) {
      const start = this.xLen * i
      console.log(`${i}:\t` , this.buf.slice(start, start + this.xLen).join(""))
    }
  }
}

class ParseError {
  line
  row
  error
  constructor(line, row, error){
    this.line = line
    this.row = row
    this.error = error
  }
}

class ParseState {
  map
  content
  // line number
  ln
  // row number
  rn
  // position in content
  i
  // track if we've determined the width if the map
  firstRow
  // track expected row length
  rowLen

  constructor(map, content, ln, rn, i, firstRow, rowLen) {
    this.map      = map
    this.content  = content
    this.ln       = ln
    this.rn       = rn
    this.i        = i
    this.firstRow = firstRow
    this.rowLen   = rowLen
  }

}

function levelParser_start(ps) {
  let error = null

  parseLoop: while (ps.i < ps.content.length) {
    console.log("start", ps.i)
    switch (ps.content[ps.i]) {
      case '/': // start of comment
        levelParser_comment(ps)
        break
      case '.': // water
      case '#': // floor
      case '~': // wall
      case 'S': // spawn
      case 'B': // box
      case 'G': // goblin
      case 'E': // exit
        error = levelParser_map(ps)
        break parseLoop
      // breaks
      case '\n':
      case '\v':
      case '\r':
      case '\f':
        ps.ln++
        ps.rn = 0
      // spaces
      case ' ':
      case '\t':
        ps.i++
        ps.rn++
        continue;

      default:
        error = new ParseError(
          ps.ln,
          ps.rn,
          "Invalid Character"
        )
        break parseLoop

    }
  }
  return error
}

function levelParser_comment(ps) {
  console.log("comment", ps.i)
  let error = null
  ps.i++
  ps.rn++
  // if / isn't immedietly followed by / it's invalid
  if (ps.i > ps.content.length || ps.content[ps.i] != '/'){ 
    error = new ParseError(
      ps.ln,
      ps.rn,
      "comment is invalid"
    )
  } else {
    // ignore anything commented
    while (ps.i < ps.content.length && ps.content[ps.i] != '\n')
      ps.i++

    ps.rn = 0
    ps.ln++
  }
  return error
}


function levelParser_map(ps) {
  let error = null
  
  parseLoop: while (ps.i < ps.content.length) {
    console.log("map", ps.content[ps.i])
    switch (ps.content[ps.i]) {
      case '.': // water
      case '#': // floor
      case '~': // wall
      case 'S': // spawn
      case 'B': // box
      case 'G': // goblin
      case 'E': // exit
        console.log(ps.map.xLen, ps.rowLen)
        ps.map.yLen++
        error = levelParser_row(ps);
        if (!ps.firstRow && ps.rowLen != ps.map.xLen) {
          error = new ParseError(
            ps.ln,
            ps.rn,
            "Row is not the same length as the first row."
          )
        }
        ps.rn = 1
        ps.ln++
        ps.i++
        ps.firstRow = false
        ps.rowLen = 0
        continue
      case '\n':
        ps.i++
        continue
      case '\v':
      case '\r':
      case '\f':
      // spaces
      case ' ':
      case '\t':
      case '/':
        error = levelParser_end(ps)
        break parseLoop

      default:
        error = new ParseError(
          ps.ln,
          ps.rn,
          "Invalid Character"
        )
        break parseLoop

    }
  }
  return error
}

function levelParser_row(ps) {
  let error = null

  parseLoop: while (ps.i < ps.content.length) {
    switch (ps.content[ps.i]) {
      case '.': // water
      case '#': // floor
      case '~': // wall
      case 'S': // spawn
      case 'B': // box
      case 'G': // goblin
      case 'E': // exit
        if (!ps.firstRow) {
          if (ps.map.xLen < ps.rowLen) {
            error = new ParseError(
              ps.ln,
              ps.rn,
              "Row is longer than first row."
            )
            break parseLoop
          }
          ps.map.buf.push(ps.content[ps.i])
          ps.rowLen++
        } else {
          ps.map.xLen++
          ps.map.buf.push(ps.content[ps.i])
        }
        ps.rn++
        ps.i++
        break
      // breaks
      case '\n':
        break parseLoop
      case '\v':
      case '\r':
      case '\f':
      // spaces
      case ' ':
      case '\t':
        error = levelParser_row_end(ps)
        continue

      default:
        error = new ParseError(
          ps.ln,
          ps.rn,
          "Invalid Character"
        )
        break parseLoop

    }
  }
  return error
}

function levelParser_row_end(ps) {
  let error = null
  parseLoop: while (ps.i < ps.content.length) {
    console.log("end row", ps.i)
    switch (ps.content[ps.i]) {
      case '\n':
        break parseLoop
      case '\v':
      case '\r':
      case '\f':
      // spaces
      case ' ':
      case '\t':
        ps.i++
        continue
      case '/':
        error = levelParser_comment(ps)
        continue
      case '.': // water
      case '#': // floor
      case '~': // wall
      case 'S': // spawn
      case 'B': // box
      case 'G': // goblin
      case 'E': // exit
        error = new ParseError(
          ps.ln,
          ps.rn,
          "whitespace in map row."
        )
        break parseLoop
    }
  }
  return error
}




function levelParser_end(ps) {
  let error = null

  parseLoop: while (ps.i < ps.content.length) {
    switch (ps.content[ps.i]) {
      case '.': // water
      case '#': // floor
      case '~': // wall
      case 'S': // spawn
      case 'B': // box
      case 'G': // goblin
      case 'E': // exit
        error = new ParseError(
          ps.ln,
          ps.rn,
          "whitespace/comments is not allowed at the start of map rows"
        )
      // breaks
      case '\n':
      case '\v':
      case '\r':
      case '\f':
      // spaces
      case ' ':
      case '\t':
        ps.i++
        continue
      case '/':
        error = levelParser_comment(ps)
        ps.i++
        continue
      default:
        error = new ParseError(
          ps.ln,
          ps.rn,
          "Invalid Character"
        )
        break parseLoop

    }
  }
  return error
}

async function readMap (filePath) {
  console.log("reading level data")
  const data = await fetch(filePath)
  const content = await data.text()

  const ps = new ParseState(
    new LevelMap(),
    content,
    1,
    1,
    0,
    true,
    0,
  )

  let error = null

  if (ps.content.length == 0) {
    error = new ParseError(
      ps.ln,
      ps.rn,
      "File length is zero"
    )
    return {map: ps.map, err: error}
  }

  error = levelParser_start(ps)
  console.log(error)
  ps.map.log()

  return {map: ps.map, err: error}
}
