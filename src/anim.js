// from https://easings.net
function easeInOutQuad(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
function easeInExpo(x)    { return x === 0 ? 0 : Math.pow(2, 10 * x - 10); }
function easeOutCubic(x)  { return 1 - Math.pow(1 - x, 3); }
function easeInCubic(x)   { return x * x * x; }
function easeOutQuad(x)   { return 1 - (1 - x) * (1 - x); }
function easeInOutSine(x) { return -(Math.cos(Math.PI * x) - 1) / 2; }

function moveTowards(current, target, maxDelta) {
  if (Math.abs(target - current) <= maxDelta) return target;
  return current + Math.sign(target - current) * maxDelta;
}

const lerp = (a, b, t) => a * (1 - t) + b * t;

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
  constructor() {
	  this.finished = true;
	  this.objects = new Map();
	  this.nextID = 1000;
	  this.playerPos = {x: 0, z: 0};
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
		startRotY: 0,
		targetRotY: 0,
		animRotYTime: 0,
		offset: vec3.fromValues(0.5, 0, 0.5),
		animTime: 0.0,
		animTotalTime: 0.3,
		animation: playerMoveAnimation
	});
	sceneRef.model.position = vec3.fromValues(pos.x + 0.5, 0, pos.z + 0.5);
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

				let rotY = this.lerpAngle(obj.startRotY, obj.targetRotY, easeInOutSine(t));
				mat4.fromYRotation(obj.sceneRef.model.rotation, rotY * Math.PI / 180);
			}
		}
		this.turnGoblins(this.playerPos);

	  this.finished = !animsInProgress;
	}

	lerpAngle(start, end, t) {
		const delta = ((end - start) % 360 + 540) % 360 - 180;
		return ((start + t * delta) % 360 + 360) % 360;
	}

	turnGoblins(p) {
		for (const obj of this.objects.values()) 
		{
			if (obj.type != 'goblin') continue;

			let x = obj.canonicalPos.x;
			let z = obj.canonicalPos.z;
			
			let newRotY = obj.targetRotY;
			
			if ((x == p.x) && (p.z > z)) { newRotY = 0; }
			if ((x == p.x) && (p.z < z)) { newRotY = 180; }
			if ((z == p.z) && (p.x > x)) { newRotY = 90; }
			if ((z == p.z) && (p.x < x)) { newRotY = 270; }

			if (newRotY == obj.targetRotY) { continue; }

			obj.startRotY = obj.targetRotY;
			obj.targetRotY = newRotY;
			obj.animRotYTime = 0.25;
		}
	}
}
