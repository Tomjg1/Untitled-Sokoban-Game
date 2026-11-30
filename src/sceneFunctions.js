function getObject(state, name) {
  let objectToFind = null;

  for (let i = 0; i < state.objects.length; i++) {
    if (state.objects[i].name === name) {
      objectToFind = state.objects[i];
      break;
    }
  }

  return objectToFind;
}

function removeObject(state, name) {
  const index = state.objects.findIndex(obj => obj.name === name);

  if (index === -1) { return null; }

  return state.objects.splice(index, 1)[0];
}

function removeObjectByRef(state, obj) {
  const index = state.objects.indexOf(obj);

  if (index === -1) { return null; }

  return state.objects.splice(index, 1)[0];
}

async function spawnObject(object, state) {
  if (object.type === "mesh") {
    return await addMesh(object);
  } else if (object.type === "cube") {
    return await addCube(object, state);
  } else if (object.type === "plane") {
    return await addPlane(object, state);
  } else if (object.type.includes("Custom")) {
    return await addCustom(object, state);
  }
}

function randomVec3(min, max) {
  return vec3.fromValues(
    Math.random(min, max),
    Math.random(min, max),
    Math.random(min, max),
  )
}
