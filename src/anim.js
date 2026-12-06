// copy pasted from https://easings.net
function easeInOutQuad(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
function easeInExpo(x)    { return x === 0 ? 0 : Math.pow(2, 10 * x - 10); }
function easeOutCubic(x)  { return 1 - Math.pow(1 - x, 3); }
function easeInCubic(x)   { return x * x * x; }
function easeOutQuad(x)   { return 1 - (1 - x) * (1 - x); }
function easeInOutSine(x) { return -(Math.cos(Math.PI * x) - 1) / 2; }
function easeOutBounce(x) {
	const n1 = 7.5625;
	const d1 = 2.75;

	if (x < 1 / d1) {
		return n1 * x * x;
	} else if (x < 2 / d1) {
		return n1 * (x -= 1.5 / d1) * x + 0.75;
	} else if (x < 2.5 / d1) {
		return n1 * (x -= 2.25 / d1) * x + 0.9375;
	} else {
		return n1 * (x -= 2.625 / d1) * x + 0.984375;
	}
}

function moveTowards(current, target, maxDelta) {
  if (Math.abs(target - current) <= maxDelta) return target;
  return current + Math.sign(target - current) * maxDelta;
}

const lerp = (a, b, t) => a * (1 - t) + b * t;
const deg2Rad = (a) => a * (Math.PI / 180);

function boxWaterDrop(a, b, t) {
	tx = easeInOutQuad(t);
	ty = easeInExpo(t);
	tz = easeInOutQuad(t);

	return vec3.fromValues(lerp(a[0], b[0], tx), lerp(a[1], b[1], ty), lerp(a[2], b[2], tz));
}

function playerMoveAnimation(a, b, t) {
	t = easeInOutQuad(t);
	let p = vec3.create();
	vec3.lerp(p, a, b, t);
	return p
}

class Animator {
  constructor(gateSceneRef) {
	  this.finished = true;
	  this.objects = new Map();
	  this.nextID = 1000;
	  this.playerPos = {x: 0, z: 0};
	  this.showGate = false;
	  this.gateStartY = 0.0;
	  this.gateTargetY = 0.0;
	  this.gateT = 0.0;
	  this.gateSceneRef = gateSceneRef;
  }

  addObject(pos, sceneRef, type) {
    const handle = `ANIM{${this.nextID++}}`;
    if (this.objects.has(handle)) { throw new Error(`Already have an object with handle ${handle}`); }
	this.objects.set(handle, {
		canonicalPos: { x: pos.x, z: pos.z },
		sceneRef: sceneRef,
		type: type,
		startPos: vec3.fromValues(pos.x, 0, pos.z),
		targetPos: vec3.fromValues(pos.x, 0, pos.z),
		startRotY: quat.create(),
		targetRotY: quat.create(),
		currentRotY: quat.create(),
		animRotYTime: 0,
		startRotZ: quat.create(),
		targetRotZ: quat.create(),
		currentRotZ: quat.create(),
		animRotZTime: 0,
		rotMatY: mat4.create(),
		rotMatZ: mat4.create(),
		offset: vec3.fromValues(0.5, 0, 0.5),
		animTime: 0.0,
		animTotalTime: 0.3,
		dead: false,
		animation: playerMoveAnimation
	});
	sceneRef.model.position = vec3.fromValues(pos.x + 0.5, 0, pos.z + 0.5);
	if (type == 'player') { sceneRef.useCentroid = false; }
	if (type == 'goblin') { sceneRef.useCentroid = false; }
    return handle;
  }

	clearObjects(state) {
		for (const {sceneRef} of this.objects.values()) {
			removeObjectByRef(state, sceneRef);
		}
		this.objects.clear();
		this.finished = true;
		this.playerPos = {x: 0, z: 0};
	}

	getMoveAnimationData(type, inWater) {
	  if (type === "box" && inWater) {
		return { animation: boxWaterDrop, duration: 0.33 };
	  }
	  return { animation: playerMoveAnimation, duration: 0.2 };
	}

	performMoves(moves) {
		if (!this.finished) return false;

		for (const move of moves) {
			const obj = this.objects.get(move.handle);
			if (!obj)
			{
				console.warn(`No animated object with handle ${move.handle} to move.`);
				continue;
			}

			vec3.set(obj.startPos, obj.canonicalPos.x, 0, obj.canonicalPos.z);
			vec3.set(obj.targetPos, move.to.x, 0, move.to.z);
			obj.canonicalPos = { x: move.to.x, z: move.to.z };
			if (obj.type == 'player') { this.playerPos = obj.canonicalPos; }
			obj.animData = this.getMoveAnimationData(obj.type, move.inWater)
			obj.animTime = move.instant ? 0.001 : obj.animData.duration;
			obj.targetPos[1] = move.inWater ? -0.8 : 0
			if (move.isDead)
			{
				if (obj.type == 'player') obj.targetPos[0] += 0.5;
				quat.setAxisAngle(obj.targetRotZ, [0, 0, 1], deg2Rad(0));
				quat.setAxisAngle(obj.targetRotZ, [0, 0, 1], deg2Rad(90));
				obj.animRotZTime = move.instant ? 0.001 : 0.66;
				obj.dead = true;
			}
		  else
		  {
			quat.setAxisAngle(obj.targetRotZ, [0, 0, 1], deg2Rad(0));
			quat.setAxisAngle(obj.targetRotZ, [0, 0, 1], deg2Rad(0));
			obj.animRotZTime = 0.001;
			obj.dead = false;
		  }
		}

		this.finished = false;
		return true;
	}

	update(deltaTime) {
		let animsInProgress = false;
		for (const obj of this.objects.values())
		{
			if (obj.animTime > 0) {
				animsInProgress = true;

				obj.animTime = Math.max(obj.animTime - deltaTime, 0);
				let t = 1 - obj.animTime / obj.animData.duration;

				obj.sceneRef.model.position = obj.animData.animation(obj.startPos, obj.targetPos, t)
				vec3.add(obj.sceneRef.model.position, obj.sceneRef.model.position, obj.offset);
			}

			if (obj.animRotYTime > 0) {
				animsInProgress = true;

				obj.animRotYTime = Math.max(obj.animRotYTime - deltaTime, 0);
				const t = 1 - obj.animRotYTime / 0.25;

				quat.slerp(obj.currentRotY, obj.startRotY, obj.targetRotY, easeInOutSine(t));
				mat4.fromQuat(obj.rotMatY, obj.currentRotY);
			}

			if (obj.animRotZTime > 0) {
				animsInProgress = true;

				obj.animRotZTime = Math.max(obj.animRotZTime - deltaTime, 0);
				const t = 1 - obj.animRotZTime / 0.66;

				quat.slerp(obj.currentRotZ, obj.startRotZ, obj.targetRotZ, easeOutBounce(t));
				mat4.fromQuat(obj.rotMatZ, obj.currentRotZ);
			}
			mat4.multiply(obj.sceneRef.model.rotation, obj.rotMatY, obj.rotMatZ);
		}
		this.turnGoblins(this.playerPos);

		if (this.gateT > 0) {
			this.gateT = Math.max(this.gateT - deltaTime, 0);
			const t = 1 - this.gateT / 0.5;

			let gateY = lerp(this.gateStartY, this.gateTargetY, t)
			this.gateSceneRef.model.position[1] = gateY;

			animsInProgress = true;
		}

	  this.finished = !animsInProgress;
	}

	setGateState(open) {
	  if (!this.showGate || open === this.gateOpen) return;

	  this.gateOpen = open;
	  this.gateStartY = this.gateSceneRef.model.position[1];
	  this.gateTargetY = open ? -2.0 : 0;  // 0 = closed height
	  this.gateT = open ? 0.5 : 0.001;
	  this.finished = false;
	}

	turnGoblins(p) {
		for (const obj of this.objects.values()) 
		{
			if (obj.type != 'goblin' || obj.dead) continue;

			let x = obj.canonicalPos.x;
			let z = obj.canonicalPos.z;
			
			const prev = quat.clone(obj.targetRotY);
			
			if ((x == p.x) && (p.z > z)) { quat.setAxisAngle(obj.targetRotY, [0, 1, 0], deg2Rad(0));}
			if ((x == p.x) && (p.z < z)) { quat.setAxisAngle(obj.targetRotY, [0, 1, 0], deg2Rad(180)); }
			if ((z == p.z) && (p.x > x)) { quat.setAxisAngle(obj.targetRotY, [0, 1, 0], deg2Rad(90)); }
			if ((z == p.z) && (p.x < x)) { quat.setAxisAngle(obj.targetRotY, [0, 1, 0], deg2Rad(270)); }

			if (quat.exactEquals(prev, obj.targetRotY)) { continue; }

			quat.copy(obj.startRotY, prev);
			obj.animRotYTime = 0.25;
		}
	}
}
