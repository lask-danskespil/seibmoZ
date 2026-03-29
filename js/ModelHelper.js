function ModelHelper() {

  const boundsMaterial = new THREE.MeshBasicMaterial( { color: 0x0f0f0f } );
  const footprintMaterial = new THREE.MeshBasicMaterial( { color: 0x000000, opacity: 0.3, transparent: true, depthWrite: false } );
  const spawnMaterial = new THREE.MeshBasicMaterial( { color: 0xaf111c, opacity: 0.85, transparent: true, depthWrite: false } );
  
  const box1Material = new THREE.MeshBasicMaterial( { map: new THREE.TextureLoader().load('assets/box_1.jpg') } );
  const box2Material = new THREE.MeshBasicMaterial( { map: new THREE.TextureLoader().load('assets/box_2.png') } );
  const box3Material = new THREE.MeshBasicMaterial( { map: new THREE.TextureLoader().load('assets/box_3.jpg') } );
  const box4Material = new THREE.MeshBasicMaterial( { map: new THREE.TextureLoader().load('assets/box_4.png') } );
  const box5Material = new THREE.MeshBasicMaterial( { map: new THREE.TextureLoader().load('assets/box_5.jpg') } );
  const box6Material = new THREE.MeshBasicMaterial( { map: new THREE.TextureLoader().load('assets/box_6.png') } );

  const brickMaterial = new THREE.MeshBasicMaterial( { map: new THREE.TextureLoader().load('assets/bricks-light.jpg') } );
  var zombieTemplate = null;
  var zombieIsLoading = false;
  var zombieSpawnQueue = [];

  //copied code
  var random = function (from, to) {
    var span = to - from;
    var number =  Math.floor((Math.random() * span) + from + 1);
    if (Math.random() < 0.5)
      return number * -1;
  
    return number;
  }

  this.createBox = function (x,y) {
    var geometry = new THREE.CubeGeometry(2,2,2);

    var material;

    switch(random(1,6)) {
      case 1:
        material = box1Material; 
        break;
      case 2:
        material = box2Material;
        break;
      case 3:
        material = box3Material;
        break;
      case 4:
        material = box4Material;
        break;
      case 5:
        material = box5Material;
        break;
      default:
        material = box6Material;
    }

    var obj = new THREE.Mesh(geometry, material);
    obj.position.set(x,1,y);

    scene.add(obj);
    obstacles.push(obj);

    return obj;
  }

  this.createZombie = function (x,y) {
    var applyZombieMaterials = function (root) {
      root.traverse(function (child) {
        if (!child.isMesh || !child.material) {
          return;
        }

        var applyToMaterial = function (material) {
          if (!material) {
            return;
          }

          if (material.color && material.color.r + material.color.g + material.color.b < 0.08) {
            material.color.setHex(0x5f7f52);
          }

          if (material.emissive) {
            material.emissive.setHex(0x1f1f1f);
          }

          if (material.isMeshStandardMaterial || material.isMeshPhysicalMaterial) {
            material.metalness = 0.05;
            material.roughness = 0.9;
          }

          material.needsUpdate = true;
        };

        if (Array.isArray(child.material)) {
          child.material.forEach(applyToMaterial);
        } else {
          applyToMaterial(child.material);
        }
      });
    };

    var spawnZombie = function (spawnX, spawnY) {
      var model = zombieTemplate.clone(true);
      model.position.set(spawnX, 1, spawnY);
      scene.add(model);
      zombies.push(model);
      return model;
    };

    if (zombieTemplate) {
      return spawnZombie(x, y);
    }

    zombieSpawnQueue.push({ x: x, y: y });

    if (zombieIsLoading) {
      return null;
    }

    zombieIsLoading = true;
    var loader = new THREE.GLTFLoader();
    loader.load('assets/zombie.glb', function (obj) {
      zombieTemplate = obj.scene;
      applyZombieMaterials(zombieTemplate);
      zombieIsLoading = false;

      zombieSpawnQueue.forEach(function (spawn) {
        spawnZombie(spawn.x, spawn.y);
      });
      zombieSpawnQueue = [];
    }, undefined, function () {
      // Fallback so gameplay still works even if the GLB fails.
      var geometry = new THREE.CylinderGeometry(0.7, 0.8, 2.2, 8);
      var material = new THREE.MeshBasicMaterial({ color: 0x4d8b40 });
      zombieSpawnQueue.forEach(function (spawn) {
        var fallback = new THREE.Mesh(geometry, material);
        fallback.position.set(spawn.x, 1.1, spawn.y);
        scene.add(fallback);
        zombies.push(fallback);
      });
      zombieSpawnQueue = [];
      zombieIsLoading = false;
    });

    return null;
  }

  this.createFootprint = function () {
    var geometry = new THREE.CylinderGeometry( 2.2, 2.2, 0.1, 32 );
    var obj = new THREE.Mesh( geometry, footprintMaterial );
    obj.name = 'footprint';
    scene.add( obj );

    return obj;
  }

  this.createSpawn = function () {
    var geometry = new THREE.CylinderGeometry( 2, 2, 0.1, 32 );
    var obj = new THREE.Mesh( geometry, spawnMaterial );
    obj.name = 'spawn';
    obj.position.x = 0;
    obj.position.z = -10;
    scene.add( obj );

    return obj;
  }

  var createBrickWall = function(x,z, wide) {
    var geometry;
    
    if (wide) {
      geometry = new THREE.CubeGeometry(5,5,0.1);
    } else {
      geometry = new THREE.CubeGeometry(0.1,5,5);
    }
    
    var obj = new THREE.Mesh( geometry, brickMaterial );
    
    if (wide) {
      obj.position.set(x+2.5,2.5,z);
    } else {
      obj.position.set(x,2.5,z+2.5);
    }
    
    scene.add(obj);
  }

  this.createBounds = function () {
    for (var i = -20; i < 20; i++) {
      //south bounds
      createBrickWall(i * 5, 100, true)

      //west
      createBrickWall(-100, i * 5, false)

      //east
      createBrickWall(100, i * 5, false)

      //north
      createBrickWall(i * 5, -100, true)
    }
  };


}
var ModelHelper = new ModelHelper();
