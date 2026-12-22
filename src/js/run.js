if(!window.THREE||!THREE.OrbitControls){msgEl.textContent='The 3D engine couldn’t load. Check your connection and reload the page.'}
else{try{main()}catch(err){msgEl.textContent='Something went wrong starting the 3D view: '+err.message;console.error(err)}}
