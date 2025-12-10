import React, { useState, useEffect, useRef } from 'react';
import { Stage, Layer, Image as KonvaImage, Rect, Line, Circle } from "react-konva";
import useImage from "use-image";


const BackgroundImage = ({ imageUrl, onImageLoad, position, scale }) => {
    const [image] = useImage(imageUrl);//resmi urldan yüklemeye 

    useEffect(() => {
        if (image) onImageLoad(image);//hazırım bilgisi
    }, [image, imageUrl, onImageLoad]);

    if (!image) return null;//resim hazır değilse null dön

    return (
        <KonvaImage 
            image={image}
            x={position.x}
            y={position.y}
            scaleX={scale}
            scaleY={scale}
        />
    );
};

const CanvasStage = ({ 
    imageUrl, 
    tool, //bbox,polygon,classification
    annotations, //Daha önce çizilmiş
    newAnnotation, //Şu an çizilen
    setNewAnnotation, 
    onDrawEnd 
}) => {
    const containerRef = useRef(null);
    const stageRef = useRef(null);//Konvayı tutar
    
    
    const isDrawingRef = useRef(false);//şu an çiziyor musun

    
    const [size, setSize] = useState({ width: 0, height: 0 });
    const [scale, setScale] = useState(1);//zum oranı
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [imgLoaded, setImgLoaded] = useState(false); //resim yüklendimi

    
    useEffect(() => {
        if (!containerRef.current) return;
        const resizeObserver = new ResizeObserver((entries) => {
            for (let entry of entries) {
                if(entry.contentRect.width > 0) {
                    setSize({
                        width: entry.contentRect.width,
                        height: entry.contentRect.height
                    });
                }
            }
        });
        resizeObserver.observe(containerRef.current);
        return () => resizeObserver.disconnect();
    }, []);

    
    const handleImageLoad = (img) => {//Resmi ekrana sığdır ama bozmamak için
        if (imgLoaded) return;//resim yüklendiyse okey
        const wrapperW = containerRef.current ? containerRef.current.offsetWidth : size.width;
        const wrapperH = containerRef.current ? containerRef.current.offsetHeight : size.height;
        if (wrapperW === 0 || wrapperH === 0) return;

        const ratio = Math.min(wrapperW / img.width, wrapperH / img.height) * 0.9;//resim ekrana sığsın diye %10 boşluk
        const x = (wrapperW - img.width * ratio) / 2;//Resmi ortaya hizalamak için
        const y = (wrapperH - img.height * ratio) / 2;

        setScale(ratio);//hesaplanan zum
        setPosition({ x, y });//Hesaplanan konum
        setImgLoaded(true); //Yüklendi işareti
    };
    
    useEffect(() => { setImgLoaded(false); }, [imageUrl]);//Eğer resim değişirse yüklenmedi

   
    
    const handleMouseDown = (e) => {
        if (tool === "hand") return;//El seçildiyse çizim yapma
        
        const stage = e.target.getStage();
        const { x: ptrX, y: ptrY } = stage.getPointerPosition();//Farenin ekrandaki yeri
        
        
        const x = (ptrX - position.x) / scale;//pixceli koordinata çevirme
        const y = (ptrY - position.y) / scale;

        if (tool === "bbox") {
            isDrawingRef.current = true; //farenin tıklandığı x ve y ilk koordinatlarını tutar
            setNewAnnotation({ type: "bbox", x, y, width: 0, height: 0, id: Date.now() });
        } else if (tool === "polygon") {
            
            if (!newAnnotation) {//ilk noktaysa
                setNewAnnotation({ type: "polygon", points: [x, y], id: Date.now() });
            } else {
                setNewAnnotation({ ...newAnnotation, points: [...newAnnotation.points, x, y] });//değilse
            }
        }
    };

    const handleMouseMove = (e) => {
        if (tool === "hand") return;
        //kordinat dönüşümü
        const stage = e.target.getStage();
        const { x: ptrX, y: ptrY } = stage.getPointerPosition();
        const x = (ptrX - position.x) / scale;
        const y = (ptrY - position.y) / scale;

        //bbox için sadece fare basılıyken çalışır
        if (tool === "bbox" && isDrawingRef.current && newAnnotation) {
            setNewAnnotation({
                ...newAnnotation,
                width: x - newAnnotation.x,
                height: y - newAnnotation.y
            });
        }
    };

    const handleMouseUp = () => {
        if (tool === "hand") return;
        if (tool === "polygon") return;

        if (tool === "bbox") {
            if (isDrawingRef.current) {
                
                isDrawingRef.current = false;//fare bırakıldıysa çizim bitti
                
                
                if (newAnnotation && (Math.abs(newAnnotation.width) > 5 || Math.abs(newAnnotation.height) > 5)) {
                    onDrawEnd(); 
                } else {
                    setNewAnnotation(null); 
                }
            }
        }
    };

    
    const handlePolygonClose = () => {
        if (newAnnotation && newAnnotation.points.length >= 6) {//üç nokta veya daha fazlaysa okey
            onDrawEnd();
        }
    };

    const handleDblClick = () => {
        if (tool === 'polygon' && newAnnotation && newAnnotation.points.length >= 6) {
            onDrawEnd();
        }
    };

    
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Enter') {
                if (tool === 'polygon' && newAnnotation?.points.length >= 6) {
                    onDrawEnd();
                }
                
                if (tool === 'bbox' && newAnnotation && Math.abs(newAnnotation.width) > 0) {
                    isDrawingRef.current = false;
                    onDrawEnd();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [tool, newAnnotation, onDrawEnd]);

    
    const handleWheel = (e) => {
        e.evt.preventDefault();
        const stage = stageRef.current;
        const oldScale = scale;
        const pointer = stage.getPointerPosition();
        const mousePointTo = {
            x: (pointer.x - position.x) / oldScale,
            y: (pointer.y - position.y) / oldScale,
        };
        const newScale = e.evt.deltaY > 0 ? oldScale / 1.1 : oldScale * 1.1;
        setPosition({
            x: pointer.x - mousePointTo.x * newScale,
            y: pointer.y - mousePointTo.y * newScale,
        });
        setScale(newScale);
    };

    return (
        <div className="canvas-area" ref={containerRef}>
            {!imageUrl ? (
                <div style={{color:'#666', display:'flex', alignItems:'center', justifyContent:'center', height:'100%'}}>
                    Resim Yükleniyor...
                </div>
            ) : (
                <Stage
                    width={size.width}
                    height={size.height}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onDblClick={handleDblClick}
                    onWheel={handleWheel}
                    ref={stageRef}
                >
                    <Layer>
                        <BackgroundImage 
                            imageUrl={imageUrl} 
                            onImageLoad={handleImageLoad} 
                            position={position}
                            scale={scale}
                        />

                        
                        {annotations.map((anno, i) => (
                            anno.type === "bbox" ? 
                            <Rect key={i} 
                                x={anno.x * scale + position.x} 
                                y={anno.y * scale + position.y} 
                                width={anno.width * scale} 
                                height={anno.height * scale} 
                                stroke={anno.color} strokeWidth={2} 
                            /> :
                            (anno.type === "polygon" ? 
                                <Line key={i}
                                    points={anno.points.map((p, idx) => idx%2===0 ? p*scale + position.x : p*scale + position.y)}
                                    stroke={anno.color} strokeWidth={2} closed
                                /> : null
                            )
                        ))}

                        
                        {newAnnotation && newAnnotation.type === "bbox" && (
                            <Rect 
                                x={newAnnotation.x * scale + position.x} 
                                y={newAnnotation.y * scale + position.y} 
                                width={newAnnotation.width * scale} 
                                height={newAnnotation.height * scale} 
                                stroke="#00D2FF" strokeWidth={2} dash={[5,5]} 
                            />
                        )}
                        {newAnnotation && newAnnotation.type === "polygon" && (
                            <>
                                <Line 
                                    points={newAnnotation.points.map((p, idx) => idx%2===0 ? p*scale + position.x : p*scale + position.y)}
                                    stroke="#00D2FF" strokeWidth={2}
                                />
                                {newAnnotation.points.length >= 2 && (
                                    <Circle 
                                        x={newAnnotation.points[0]*scale + position.x}
                                        y={newAnnotation.points[1]*scale + position.y}
                                        radius={8} fill="transparent" stroke="red" strokeWidth={1}
                                        onClick={handlePolygonClose}
                                        onMouseEnter={e => {
                                            e.target.getStage().container().style.cursor = "pointer";
                                            e.target.fill("red");
                                        }}
                                        onMouseLeave={e => {
                                            e.target.getStage().container().style.cursor = "default";
                                            e.target.fill("transparent");
                                        }}
                                    />
                                )}
                            </>
                        )}
                    </Layer>
                </Stage>
            )}
        </div>
    );
};

export default CanvasStage;