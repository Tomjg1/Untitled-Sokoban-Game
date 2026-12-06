const LEVEL_CONTROLS = false;
const LEVEL_DATA = [
		{
			envFile: "L1.obj",
		    mapFile: "L1_Map.txt",
			cameraPerspective: {
				position: [8, 5.5, 6.5],
				direction: [0, -0.8414708971977234, -0.5403023362159729],
				up: [0, 1, 0]
			},
			cameraOrthographic: {
				position: [8, 10, 6],
				direction: [0, -1, 0],
				up: [0, 0, -1]
			},
		},
		{
			envFile: "L2.obj",
			mapFile: "L2_Map.txt",
			envStoneFile: "L2_stone.obj",
			cameraPerspective: {
				position: [9.447597559541464, 5.494112342596054, 11.106341946870089],
				direction: [0, -0.8414708971977234, -0.5403023362159729],
				up: [0, 1, 0]
			},
			cameraOrthographic: {
				position: [8, 10, 6],
				direction: [0, -1, 0],
				up: [0, 0, -1]
			},
		},
		{
			envFile: "L3.obj",
			envStoneFile: "L3_stone.obj",
		    mapFile: "L3_Map.txt",
			cameraPerspective: {
				position: [5.5, 5.5, 7.5],
				direction: [0, -0.8414708971977234, -0.5403023362159729],
				up: [0, 1, 0]
			},
			cameraOrthographic: {
				position: [8, 10, 6],
				direction: [0, -1, 0],
				up: [0, 0, -1]
			},
		},
		{
			envFile: "L4.obj",
			envStoneFile: "L4_stone.obj",
		    mapFile: "L4_Map.txt",
			cameraPerspective: {
				position: [
    7.250000033527613,
    4.549999985843897,
    6.850000005215406
],
				direction: [
    0,
    -0.8414708971977234,
    -0.5403023362159729
],
				up: [0, 1, 0]
			},
			cameraOrthographic: {
				position: [8, 10, 6],
				direction: [0, -1, 0],
				up: [0, 0, -1]
			},
		},
		{
			mapFile: "L5_Map.txt",
			envStoneFile: "L5_stone.obj",
			cameraPerspective: {
				position: [
    7.4475975297391415,
    6.6941123604774475,
    13.306341979652643
],
				direction: [
    0,
    -0.8414708971977234,
    -0.5403023362159729
],
				up: [0, 1, 0]
			},
			cameraOrthographic: {
				position: [8, 10, 6],
				direction: [0, -1, 0],
				up: [0, 0, -1]
			},
		},
		{
			envFile: "Win.obj",
			envStoneFile: "Win_stone.obj",
		    mapFile: "Win_Map.txt",
			cameraPerspective: {
				position: [
    1.5,
    3.5,
    6.0
],
				direction: [
    0,
    -0.7446430286447427,
    -0.6674628418436205
],
				up: [0, 1, 0]
			},
			cameraOrthographic: {
				position: [8, 10, 6],
				direction: [0, -1, 0],
				up: [0, 0, -1]
			},
		},
]

class Game {
  constructor(state) {
    this.state = state;
    this.spawnedObjects = [];
    this.collidableObjects = [];
    this.move_buffer = new Input(1)
  }

  // example - we can add our own custom method to our game and call it using 'this.customMethod()'
  // customMethod() {
  //   console.log("Custom method!");
  // }
	
	async createAnimatedObject(position, type) {
		const objNames = new Map([
		  ["box", "Box.obj"],
		  ["player", "Player.obj"],
		  ["goblin", "Goblin.obj"],
		]);

		const objMaterials = new Map([
		  ["box", { diffuse: vec3.fromValues(1.0, 1.0, 1.0), diffuseTexture: { name: "Universal_A_Alb.png"}}],
		  ["goblin", { diffuse: vec3.fromValues(1.0, 1.0, 1.0), diffuseTexture: { name: "Universal_A_Alb.png"}}],
		  ["player", { diffuse: vec3.fromValues(1.0, 1.0, 1.0), diffuseTexture: {}}],
		]);

		var sceneObject = await spawnObject({
		  name: `Object`, type: "mesh", fileName: objNames.get(type),
		  material: objMaterials.get(type),
		  position: vec3.fromValues(0, 0, 0), scale: vec3.fromValues(1.0, 1.0, 1.0)
		}, this.state);

		return this.state.animator.addObject(position, sceneObject, type);
	}

  // example - create a collider on our object with various fields we might need (you will likely need to add/remove/edit how this works)
  // createSphereCollider(object, radius, onCollide = null) {
  //   object.collider = {
  //     type: "SPHERE",
  //     radius: radius,
  //     onCollide: onCollide ? onCollide : (otherObject) => {
  //       console.log(`Collided with ${otherObject.name}`);
  //     }
  //   };
  //   this.collidableObjects.push(object);
  // }

  // example - function to check if an object is colliding with collidable objects
  // checkCollision(object) {
  //   // loop over all the other collidable objects 
  //   this.collidableObjects.forEach(otherObject => {
  //     // probably don't need to collide with ourselves
  //     if (object.name === otherObject.name) {
  //       return;
  //     }
  //     // do a check to see if we have collided, if we have we can call object.onCollide(otherObject) which will
  //     // call the onCollide we define for that specific object. This way we can handle collisions identically for all
  //     // objects that can collide but they can do different things (ie. player colliding vs projectile colliding)
  //     // use the modeling transformation for object and otherObject to transform position into current location
  //     // ie: 
  //     // if (collide){ object.collider.onCollide(otherObject) } // fires what we defined our object should do when it collides
  //   });
  // }
   setupControls() {
		this.heldKeys = new Set();

		this.onKeyDown = (e) => {
		  if (e.repeat) return;
		  this.heldKeys.add(e.key);

      const move = new Move()
      move.type = MOVE_TYPE.PLAYER
		  switch (e.key) {
      case "z":
          e.preventDefault()
          move.type = MOVE_TYPE.REWIND
          this.move_buffer.putInput(move)
          break
			case "a":
			  e.preventDefault();
        move.x = -1
        this.move_buffer.putInput(move)
			  break;
			case "d":
			  e.preventDefault();
        move.x = 1
        this.move_buffer.putInput(move)
			  break;
			case "w":
			  e.preventDefault();
        move.y = -1
        this.move_buffer.putInput(move)
			  break;
			case "s":
			  e.preventDefault();
        move.y = 1
        this.move_buffer.putInput(move)
			  break;
			case "q":
			  e.preventDefault();
			  this.state.topDownView = !this.state.topDownView;
			  if (this.state.topDownView) {
				  this.state.camera.position = vec3.clone(LEVEL_DATA[this.state.currentLevel].cameraOrthographic.position);
				  this.state.camera.direction = vec3.clone(LEVEL_DATA[this.state.currentLevel].cameraOrthographic.direction);
				  this.state.camera.up = vec3.clone(LEVEL_DATA[this.state.currentLevel].cameraOrthographic.up);
			  }
			  else
			  {
				  this.state.camera.position = vec3.clone(LEVEL_DATA[this.state.currentLevel].cameraPerspective.position);
				  this.state.camera.direction = vec3.clone(LEVEL_DATA[this.state.currentLevel].cameraPerspective.direction);
				  this.state.camera.up = vec3.clone(LEVEL_DATA[this.state.currentLevel].cameraPerspective.up);
			  }
			  break;
			case "r":
			  e.preventDefault();
			  this.startLevelTransition(this.state.currentLevel)
			  break;
			case "0":
			  e.preventDefault();
			  this.state.showFramebuffers = !this.state.showFramebuffers;
			  break;
			case "1":
			  e.preventDefault();
			  if (LEVEL_CONTROLS) { this.startLevelTransition(0); }
			  break;
			case "2":
			  e.preventDefault();
			  if (LEVEL_CONTROLS) { this.startLevelTransition(1); }
			  break;
			case "3":
			  e.preventDefault();
			  if (LEVEL_CONTROLS) { this.startLevelTransition(2); }
			  break;
			case "4":
			  e.preventDefault();
			  if (LEVEL_CONTROLS) { this.startLevelTransition(3); }
			  break;
			case "5":
			  e.preventDefault();
			  if (LEVEL_CONTROLS) { this.startLevelTransition(4); }
			  break;
			default:
			  break;
		  }
		};

		this.onKeyUp = (e) => this.heldKeys.delete(e.key);

		document.addEventListener("keydown", this.onKeyDown);
		document.addEventListener("keyup", this.onKeyUp);
	  }

  async loadLevel(index) {
	  	this.state.animator.clearObjects(state);
	  	removeObject(this.state, 'Env_Main');
	  	removeObject(this.state, 'Env_Stone');

	    if (LEVEL_DATA[index].envFile)
		{
			await spawnObject({name: `Env_Main`, type: "mesh", fileName: LEVEL_DATA[index].envFile,
			  material: { diffuse: vec3.fromValues(1.0, 1.0, 1.0), diffuseTexture: { name: "Universal_A_Alb.png", }, },
			  position: vec3.fromValues(0, 0, 0), scale: vec3.fromValues(1.0, 1.0, 1.0)
			}, this.state);
		}
	    if (LEVEL_DATA[index].envStoneFile)
		{
			await spawnObject({name: `Env_Stone`, type: "mesh", fileName: LEVEL_DATA[index].envStoneFile,
				  material: { diffuse: vec3.fromValues(1.0, 1.0, 1.0), diffuseTexture: { name: "Stone_Alb_Border.png", }, normalTexture: { name: "Stone_Nrm.png", }},
				  position: vec3.fromValues(0, 0, 0), scale: vec3.fromValues(1.0, 1.0, 1.0)
			}, this.state);
		}

		this.state.camera.position = LEVEL_DATA[index].cameraPerspective.position;
		this.state.camera.direction = LEVEL_DATA[index].cameraPerspective.direction;

		this.state.currentLevel = index;

    const {map, err} = await readMap(`assets/levels/${LEVEL_DATA[this.state.currentLevel].mapFile}`)
    if (err != null) {
      console.log(err.error)
      return
    }
    this.gameMap = map
    this.level_state = new LevelState(this.gameMap)

	this.state.goalObject.model.position = vec3.fromValues(this.level_state.exit_pos.x + 0.5, 0, this.level_state.exit_pos.y + 0.5);
	this.state.animator.showGate = this.level_state.has_gate;
	if (this.level_state.has_gate)
  	{
		this.state.gateObject.model.position = vec3.fromValues(this.level_state.gate_pos.x , 0, this.level_state.gate_pos.y);
  	}

    const pending = [];
    loadObjects(this.level_state, (p) => {
      pending.push(
      this.createAnimatedObject({ x: p.x, z: p.y }, p.graphic)
        .then(handle => { p.animHandle = handle; })
      );
    });
    await Promise.all(pending);

  }

  startLevelTransition(nextLevel) {
	  this.state.swappingLevel = true;
	  this.state.swapProgress = 0.0;
	  this.state.nextLevel = nextLevel;
	  this.startFogAnim(1.0)
  }

  startFogAnim(target) {
		this.state.fogAnimFrom = this.state.fogAmount;
		this.state.fogAnimTo = target;
		this.state.fogAnimT = 0.0;
  }

  animateFog(deltaTime) {
	  if (this.state.swappingLevel)
	  {
		  this.state.fogAnimT = Math.min(this.state.fogAnimT + Math.min(deltaTime, 0.05), 1);
		  this.state.fogAmount = lerp(this.state.fogAnimFrom, this.state.fogAnimTo, easeInCubic(this.state.fogAnimT));
	  }
	  else
	  {
		  this.state.fogAnimT = Math.min(this.state.fogAnimT + Math.min(deltaTime * 0.5, 0.05), 1);
		  this.state.fogAmount = lerp(this.state.fogAnimFrom, this.state.fogAnimTo, easeOutCubic(this.state.fogAnimT));
	  }
  }

  // runs once on startup after the scene loads the objects
  async onStart() {
    console.log("On start");
    this.state.currentLevel = 0;
    this.state.topDownView = false;
    this.state.swappingLevel = false;
    this.state.swapProgress = 0.0;
    this.state.nextLevel = 0;
    this.state.camera.position = LEVEL_DATA[this.state.currentLevel].cameraPerspective.position;
    this.state.camera.direction = LEVEL_DATA[this.state.currentLevel].cameraPerspective.direction;

    /*const {map, err} = await readMap(`assets/levels/${LEVEL_DATA[this.state.currentLevel].mapFile}`)
    if (err != null) {
      console.log(err.error)
      return
    }
    this.gameMap = map
    this.level_state = new LevelState(this.gameMap)*/

    this.state.cameraViewMatrix = mat4.create();
    this.state.cameraProjMatrix = mat4.create();
    this.state.sunViewMatrix = mat4.create();
    this.state.sunProjMatrix = mat4.create();
    this.state.sunVPMatrix = mat4.create();

    this.state.fogColor = vec3.fromValues(0.9, 0.85, 1.0);
    this.state.fogStart = 6.0;
    this.state.fogEnd = 18.0;
    this.state.fogAmount = 1.0;

    this.state.fogAnimFrom = 1.0;
    this.state.fogAnimTo = 1.0;
    this.state.fogAnimT = 1.0;

    this.state.showFramebuffers = false;
    

    this.state.goalObject = await addMesh({name: `Goal`, type: "mesh", fileName: "Goal.obj",
		  material: { diffuse: vec3.fromValues(1.0, 1.0, 1.0), diffuseTexture: {
			  //name: "Universal_A_Alb.png",
			},
		  },
			position: vec3.fromValues(16.5, 0, 3.5), scale: vec3.fromValues(1.0, 1.0, 1.0)
		}, null, null, false);

    this.state.gateObject = await addMesh({name: `Gate`, type: "mesh", fileName: "Gate.obj",
		  material: { diffuse: vec3.fromValues(1.0, 1.0, 1.0), diffuseTexture: {
			  //name: "Universal_A_Alb.png",
			},
		  },
			position: vec3.fromValues(16.5, 0, 3.5), scale: vec3.fromValues(1.0, 1.0, 1.0)
		}, null, null, false);

    this.state.animator = new Animator(this.state.gateObject);

    // // this just prevents the context menu from popping up when you right click
    // document.addEventListener("contextmenu", (e) => {
    //   e.preventDefault();
    // }, false);

    // // example - set an object in onStart before starting our render loop!
    // this.cube = getObject(this.state, "cube1");
    // const otherCube = getObject(this.state, "cube2"); // we wont save this as instance var since we dont plan on using it in update

    // // example - create sphere colliders on our two objects as an example, we give 2 objects colliders otherwise
    // // no collision can happen
    // this.createSphereCollider(this.cube, 0.5, (otherObject) => {
    //   console.log(`This is a custom collision of ${otherObject.name}`)
    // });
    // // this.createSphereCollider(otherCube, 0.5);

    // // example - setting up a key press event to move an object in the scene
    // document.addEventListener("keypress", (e) => {
    //   e.preventDefault();

    //   switch (e.key) {
    //     case "a":
    //       this.cube.translate(vec3.fromValues(0.5, 0, 0));
    //       break;

    //     case "d":
    //       this.cube.translate(vec3.fromValues(-0.5, 0, 0));
    //       break;

    //     default:
    //       break;
    //   }
    // });

    // calling our custom method! (we could put spawning logic, collision logic etc in there ;)
    // this.customMethod();

    // example: spawn some stuff before the scene starts
    // for (let i = 0; i < 10; i++) {
    //     for (let j = 0; j < 10; j++) {
    //         for (let k = 0; k < 10; k++) {
    //             spawnObject({
    //                 name: `new-Object${i}${j}${k}`,
    //                 type: "cube",
    //                 material: {
    //                     diffuse: randomVec3(0, 1)
    //                 },
    //                 position: vec3.fromValues(4 - i, 5 - j, 10 - k),
    //                 scale: vec3.fromValues(0.5, 0.5, 0.5)
    //             }, this.state);
    //         }
    //     }
    // }

    // example: spawn in objects, set constantRotate to true for them (used below) and give them a collider
    //   for (let i = 0; i < 2; i++) {
    //     let tempObject = await spawnObject({
    //       name: `new-Object${i}`,
    //       type: "cube",
    //       material: {
    //         diffuse: randomVec3(0, 1)
    //       },
    //       position: vec3.fromValues(4 - i, 0, 0),
    //       scale: vec3.fromValues(0.5, 0.5, 0.5)
    //     }, this.state);


    //     tempObject.constantRotate = true;         // lets add a flag so we can access it later
    //     this.spawnedObjects.push(tempObject);     // add these to a spawned objects list
    //     this.collidableObjects.push(tempObject);  // say these can be collided into
    //   }
	
  /*loadObjects(this.level_state, (p) => {
    this.createAnimatedObject({x: p.x, z: p.y}, p.graphic)
  })*/

	this.state.nextBoxMove = performance.now();
	this.setupControls();

	await this.loadLevel(0);

	this.startFogAnim(0.0);
  }

	updateCamera()
	{
		if (this.heldKeys.has("ArrowDown"))  { vec3.add(this.state.camera.position, this.state.camera.position, vec3.fromValues(0, 0, 0.05))}
		if (this.heldKeys.has("ArrowUp")) 	 { vec3.add(this.state.camera.position, this.state.camera.position, vec3.fromValues(0, 0, -0.05))}
		if (this.heldKeys.has("ArrowLeft"))  { vec3.add(this.state.camera.position, this.state.camera.position, vec3.fromValues(-0.05, 0, 0))}
		if (this.heldKeys.has("ArrowRight")) { vec3.add(this.state.camera.position, this.state.camera.position, vec3.fromValues(0.05, 0, 0))}
		if (this.heldKeys.has("[")) vec3.rotateX(this.state.camera.direction, this.state.camera.direction, [0, 0, 0], -0.01);
		if (this.heldKeys.has("]")) vec3.rotateX(this.state.camera.direction, this.state.camera.direction, [0, 0, 0], 0.01);
		if (this.heldKeys.has("=")) { vec3.add(this.state.camera.position, this.state.camera.position, vec3.fromValues(0, 0.05, 0))}
		if (this.heldKeys.has("-")) { vec3.add(this.state.camera.position, this.state.camera.position, vec3.fromValues(0, -0.05, 0))}

		const lookAtPos = vec3.add(vec3.create(), this.state.camera.position, this.state.camera.direction);
		mat4.lookAt(this.state.cameraViewMatrix, this.state.camera.position, lookAtPos, this.state.camera.up);

		let aspect = state.canvas.clientWidth / state.canvas.clientHeight; // Aspect ratio of the canvas
		let near = 0.1; // Near clipping plane
		let far = 100.0; // Far clipping plane
		if (this.state.topDownView) // Use ortho
		{
			let zoom = 7;
			mat4.ortho(this.state.cameraProjMatrix, -zoom * aspect, zoom * aspect, -zoom, zoom, near, far);
		}
		else // Use Perspective Matrix
		{
			let fovy = 85.0 * Math.PI / 180.0; // Vertical field of view in radians
			mat4.perspective(this.state.cameraProjMatrix, fovy, aspect, near, far);
		}
	}

  // Runs once every frame non stop after the scene loads
  onUpdate(deltaTime) {
    this.state.animator.update(deltaTime)
    // TODO - Here we can add game logic, like moving game objects, detecting collisions, you name it. Examples of functions can be found in sceneFunctions

    // example: Rotate a single object we defined in our start method
    // this.cube.rotate('x', deltaTime * 0.5);

    // example: Rotate all objects in the scene marked with a flag
    // this.state.objects.forEach((object) => {
    //   if (object.constantRotate) {
    //object.rotate('y', deltaTime * 0.5);
    //   }
    // });

    // simulate a collision between the first spawned object and 'cube' 
    // if (this.spawnedObjects[0].collidable) {
    //     this.spawnedObjects[0].onCollide(this.cube);
    // }

    // example: Rotate all the 'spawned' objects in the scene
    // this.spawnedObjects.forEach((object) => {
    //     object.rotate('y', deltaTime * 0.5);
    // });


    // example - call our collision check method on our cube
    // this.checkCollision(this.cube);
    if (this.state.animator.finished && this.state.nextBoxMove < performance.now()) {
      let moves = []
      updateState(
        this.level_state, 
        ()=>{ return this.move_buffer.getInput() },
        (ls, piece_idx, new_x, new_y) => {
          const piece = ls.pieces[piece_idx]
          console.log(`Movin&&piece ${piece.animHandle} to (${piece.x},${piece.y})`)
          let move = {
            handle: piece.animHandle,
            to: {x: new_x, z: new_y}, 
            instant: false,
            isDead: false
          }
          // check to see if we need to drop it in the water if it can float
          const sq = ls.board.getSquare(new_x, new_y)
          const hasFloater = ls.pieces[sq.water_slot_idx].floats
          if (piece.floats && sq.water && !hasFloater) {
            move.inWater = true
          }
          if (piece.dead) {
            move.isDead = true
          }
          moves.push(move);
        },
        (ls, piece_idx, new_x, new_y) => {
          const piece = ls.pieces[piece_idx]
          console.log(`Movin&&piece ${piece.animHandle} to (${piece.x},${piece.y})`)
          let move = {
            handle: piece.animHandle,
            to: {x: new_x, z: new_y}, 
            instant: true,
            isDead : false,
          }
          moves.push(move);
        }
      )
      this.state.animator.performMoves(moves)
	  this.state.animator.setGateState(this.level_state.goblins_dead)
      this.updateCamera();
      this.animateFog(deltaTime);
    }
    if (hasWon(this.level_state) && this.state.swappingLevel == false) {
      this.level_state.won = false // HACK
      console.log(hasWon(this.level_state))
      console.log("swapping ========================")
			this.startLevelTransition((this.state.currentLevel + 1) % LEVEL_DATA.length)
      // level transition
    }

	if (this.state.swappingLevel == true && this.state.swapProgress < 1) {
		this.state.swapProgress = Math.min(this.state.swapProgress + deltaTime * 0.75, 1);
		if (this.state.swapProgress == 1) {
			this.startFogAnim(0.0);
			this.loadLevel(this.state.nextLevel);
			this.state.swappingLevel = false;
		}
	}

	// Sun view and projection
	const sunDir = vec3.fromValues(-1, -1, 1);
	const worldCenter = calculateWorldCenter(18, 12);
	calculateSunViewMatrix(this.state.sunViewMatrix, worldCenter, sunDir);
	calculateSunProjMatrix(this.state.sunProjMatrix, calculateWorldRadius(18,12), 5);
	mat4.mul(this.state.sunVPMatrix, this.state.sunProjMatrix, this.state.sunViewMatrix);
 }
}

function calculateSunViewMatrix(out, center, sunDir, distance = 10, up = [0, 1, 0]) {
	const dir = vec3.normalize(vec3.create(), sunDir);
	const eye = vec3.scaleAndAdd(vec3.create(), center, dir, -distance);

	// Avoid a degenerate lookAt when the sun is (nearly) parallel to up
	const safeUp = Math.abs(vec3.dot(dir, up)) > 0.999 ? [0, 0, 1] : up;

	return mat4.lookAt(out, eye, center, safeUp);
}

function calculateSunProjMatrix(out, sceneRadius, distance) {
	return mat4.ortho(out, -sceneRadius, sceneRadius, -sceneRadius, sceneRadius, 0.1, sceneRadius + distance);
}

function calculateWorldCenter(width, height) {
	return vec3.fromValues(width / 2.0, 0.0, height / 2.0);
}

function calculateWorldRadius(width, height) {
  return Math.hypot(width, height) / 2;
}
