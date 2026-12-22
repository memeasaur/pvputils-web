'use client';
import {type ChangeEvent, useRef, useState} from "react";
import type {PackUpdateWorkerFormData, PackUpdateWorkerRequest, PackUpdateWorkerResponse, UpdatedPack} from './types';
import type {UUID} from "node:crypto";

const VERSION = 0.9 // TODO -> dynamically get this from supabase
export default function PackUpdater() {
    // const [history, setHistory] = useState<Database["public"]["Tables"]["packupdater_cache"]["Row"][]>([]);
    // useEffect(() => {
    //     (async () => {
    //         const {
    //             data: packUpdaterHistoryData,
    //             error: error2
    //         } = await SUPABASE
    //             .from('packupdater_cache')
    //             .select('*')
    //         if (error2)
    //             throw new Error(error2.message)
    //         setHistory(packUpdaterHistoryData)
    //     })()
    // }) TODO anonymous auth
    const [updatedPacks, setUpdatedPacks] = useState<UpdatedPack[]>([]);
    // const [clickedUpdatedPacksUrls, setClickedUpdatedPacksUrls] = useState<Set<string>>(new Set());
    const [packUpdaterMessages, setPackUpdaterMessages] = useState<{ uuid: UUID; message: string }[]>([]);
    const workersCounter = useRef(0)
    const tasks = useRef<PackUpdateWorkerRequest[]>([])
    const [pendingCount, setPendingCount] = useState(0) // queued + in progress
    const [isDownloading, setIsDownloading] = useState(false);

    function addMessage(uuid: UUID, message: string) {
        setPackUpdaterMessages(current => [{uuid, message}, ...current])
    }

    function startWorker(firstRequest: PackUpdateWorkerRequest) {
        const worker = new Worker(new URL('./packupdateworker.ts', import.meta.url))
        let request = firstRequest
        workersCounter.current++

        function run() {
            addMessage(request.uuid, request.packName + " started")
            worker.postMessage(request)
        }

        function finish() {
            setPendingCount(count => count - 1)
            const next = tasks.current.pop()
            if (next) {
                request = next
                run()
            } else {
                worker.terminate()
                workersCounter.current--
            }
        }

        worker.onmessage = (e: MessageEvent<PackUpdateWorkerResponse>) => {
            const data = e.data
            if (data.status === "success") {
                setUpdatedPacks(current => [data, ...current])
                addMessage(data.uuid, data.updatedPackName + " finished")
            } else
                addMessage(data.uuid, request.packName + " failed: " + data.message)
            finish()
        }
        worker.onerror = e => { // the worker script itself failed to load or crashed
            addMessage(request.uuid, request.packName + " failed: " + (e.message || "worker crashed"))
            finish()
        }
        run()
    }

    return ( // TODO -> this shit should NOT be a form, at least not one that isn't able to message web workers
        <div className={"grid grid-cols-2 w-max auto-cols-auto gap-4"}>
            <form className={"flex flex-col gap-2"}>
                <div className={"flex flex-col gap-1"}>
                    <label className={"flex gap-2"}>
                        <input name={"isPackNameWatermarkEnabled"} defaultChecked type={"checkbox"}/>pack name
                        watermark <i>customizable</i>
                    </label>
                    <div className={"flex gap-2"}>
                        <input type={"checkbox"} className={"invisible"}/>
                        <input name={"packNameWatermark"} placeholder={"(1.21.4)"} type={"text"} onClick={e => {
                            const target = e.currentTarget
                            if (!target.value)
                                target.value = target.placeholder
                        }}/>
                    </div>
                </div>

                <div className={"flex flex-col gap-1"}>
                    <label className={"flex gap-2"}>
                        <input name={"isPackDescriptionWatermarkEnabled"} defaultChecked type={"checkbox"}/>pack
                        description watermark <i>customizable</i>
                    </label>
                    <div className={"flex gap-2"}>
                        <input type={"checkbox"} className={"invisible"}/>
                        <input name={"packDescriptionWatermark"}
                               placeholder={"(updated by pvputils.vercel.app, v" + VERSION + ")"} type={"text"}
                               onClick={e => {
                                   const target = e.currentTarget
                                   if (!target.value)
                                       target.value = target.placeholder // TODO -> I can't do this in a function because im too stupid
                               }}/>
                    </div>
                </div>

                <label className={"flex gap-2"}>
                    <input name={"isVanillaAssetsBase"} defaultChecked type={"checkbox"}></input>
                    use 1.7/1.8 vanilla assets base
                </label>

                <label className={"flex gap-2"}>
                    <input name={"isNetheriteWeapons"} defaultChecked type={"checkbox"} onChange={e =>
                        handleCheckboxHiddenVanillaDiv("generatedNetheriteConfig", e)}></input>generate netherite by
                    recoloring pack&#39;s diamond
                </label>
                <div id={"generatedNetheriteConfig"} className={"flex gap-1"}>
                    <input type={"checkbox"} className={"invisible"}/>
                    <div className={"flex flex-col gap-1"}>
                        <div className={"flex gap-1"}>
                            <label className={"flex gap-1"}>
                                <input name={"blendMode"} defaultChecked type={"radio"} value={"multiply"}/>multiply
                                (darker)
                            </label>
                            <label className={"flex gap-1"}>
                                <input name={"blendMode"} type={"radio"} value={"overlay"}/>overlay (lighter)
                            </label>
                        </div>
                        <label className={"flex gap-1"}>
                            <input defaultChecked name={"isNetheriteTools"} type={"checkbox"}/>tools included
                        </label>
                    </div>
                </div>
                {/*<label className={"flex gap-2"}>*/}
                {/*    <input type={"text"}/>*/}
                {/*</label>TODO -> custom netherite colors option*/}

                <label className={"flex gap-2"}>
                    <input name={"isBlinkingHeartSpriteRemoved"} defaultChecked type={"checkbox"}></input>remove
                    blinking heart sprites
                </label>
                <label className={"flex gap-2"}>
                    <input name={"isWitherHeartSpriteRecolored"} defaultChecked type={"checkbox"}></input>recolor wither
                    heart sprites white
                </label>
                {/*TODO -> choose wither heart recolor color*/}
                {/*<label className={"flex gap-2"}>*/}
                {/*    <input defaultChecked type={"checkbox"}></input>*/}
                {/*    make string red*/}
                {/*</label>TODO remove, pretty sure you can pearl through string now anyway*/}

                <label className={"flex gap-2"}>
                    <input name={"isModernBasePackEnabled"} type={"checkbox"} onChange={e =>
                        handleCheckboxHiddenVanillaDiv("hiddenBasePackUploads", e)}></input>
                    use modern base pack <span>(<a href={"https://faithfulpack.net/"} target={"_blank"}
                                                   style={{color: "blue", textDecoration: 'underline'}}>faithful</a> recommended)</span>
                </label>
                <div id={"hiddenBasePackUploads"} hidden={true} className={"flex gap-2"}
                     title={"based on grass_top.png"}>
                    <input type={"checkbox"} className={"invisible"}/>
                    <div className={"flex flex-col gap-2"}>
                        <label className={"flex gap-2 justify-between"}>
                            default<input name={"defaultPack"} type={"file"}></input>
                        </label>
                        <label className={"flex gap-2 justify-between"}>
                            if 64x64+<input name={"64xPack"} type={"file"}></input>
                        </label>
                        <label className={"flex gap-2 justify-between"}>
                            else if 32x32<input name={"32xPack"} type={"file"}></input>
                        </label>
                        <label className={"flex gap-2 justify-between"}>
                            else if 16x16<input name={"16xPack"} type={"file"}></input>
                        </label>
                        <i>
                            updater picks from these, if present, for each pack
                        </i>
                    </div>
                </div>

                <label className={"flex gap-2"}>
                    <input name={"isBackwardCompatible"} type={"checkbox"}></input>maintain 1.7 backwards-compatibility
                    (large file size)
                </label>

                <label className={"flex gap-2"}>
                    <input name={"isFontDeleted"} type={"checkbox"}></input>delete pack&#39;s font (some 1.7 pack&#39;s fonts are fucked)
                </label>

                {/*<div className={"flex gap-2"}>*/}
                {/*    <input type={"checkbox"} className={"invisible"}/>*/}
                {/*    <label>*/}
                {/*        <input name={"userName"} type={"text"} placeholder={"anon (valid igns only)"}></input>*/}
                {/*    </label>*/}
                {/*</div>TODO remove?*/}

                <div className={"flex gap-4"}>
                    <div className={"flex flex-col gap-4"}>
                        <label className={"nextButton"}>
                            upload packs {/*TODO icon?*/}
                            <input hidden multiple type="file" onChange={async e => {
                                const packs = e.target.files;
                                const form = e.target.form
                                if (!packs || !form)
                                    alert("invalid upload")
                                // TODO -> refresh (?)
                                else {
                                    const formData = new FormData(form) // TODO -> this form shit was a bad idea
                                    const packNameWatermark = getText(formData, "packNameWatermark") || "(1.21.4)" // TODO -> this doesn't handle " "
                                    const packDescriptionWatermark = getText(formData, "packDescriptionWatermark") || "(generated by pvputils.vercel.app, v" + VERSION + ")"
                                    const packDefault = formData.get("defaultPack");
                                    const pack64 = formData.get("64xPack")
                                    const pack32 = formData.get("32xPack");
                                    const pack16 = formData.get("16xPack");
                                    const packUpdateWorkerFormData: PackUpdateWorkerFormData = {
                                        blendMode: formData.get("blendMode") === "multiply"
                                            ? "multiply"
                                            : "overlay",
                                        "1.8Assets": formData.get("isVanillaAssetsBase")
                                            ? (await (await fetch("/1.8-assets.zip"))
                                                .blob())
                                            // (await supabaseClient
                                            //     .storage
                                            //     .from('packs')
                                            //     .download('1.8-assets.zip'))
                                            //     .data
                                            : null,
                                        defaultPack: packDefault instanceof File ? packDefault : null,
                                        "64xPack": pack64 instanceof File ? pack64 : null,
                                        "32xPack": pack32 instanceof File ? pack32 : null,
                                        "16xPack": pack16 instanceof File ? pack16 : null,
                                        isModernBasePackEnabled: formData.get("isModernBasePackEnabled") !== null,
                                        isBlinkingHeartSpriteRemoved: formData.get("isBlinkingHeartSpriteRemoved") !== null,
                                        isWitherHeartSpriteRecolored: formData.get("isWitherHeartSpriteRecolored") !== null,
                                        isBackwardCompatible: formData.get("isBackwardCompatible") !== null,
                                        packDescriptionWatermark: formData.get("isPackDescriptionWatermarkEnabled")
                                            ? packDescriptionWatermark
                                            : null,
                                        isNetheriteWeapons: formData.get("isNetheriteWeapons") !== null,
                                        isNetheriteTools: formData.get("isNetheriteTools") !== null,
                                        packNameWatermark: formData.get("isPackNameWatermarkEnabled")
                                            ? packNameWatermark
                                            : null,
                                        isFontDeleted: formData.get("isFontDeleted") !== null
                                    }
                                    for (const pack of packs) {
                                        const packName = pack.name
                                        const uuid = crypto.randomUUID() as UUID
                                        const request: PackUpdateWorkerRequest = {pack, packName, formData: packUpdateWorkerFormData, uuid}
                                        setPendingCount(count => count + 1)
                                        if (workersCounter.current < 4) // TODO -> different handling per device (?)
                                            startWorker(request)
                                        else {
                                            tasks.current.push(request)
                                            addMessage(uuid, packName + " queued")
                                        }
                                    }
                                }
                            }}/>
                        </label>
                        <ul className={"flex flex-col gap-2 grow font-[family-name:var(--font-geist-mono)]"}> {/*TODO -> this scrolls and it's height is determined by updatedPacks ol height*/}
                            {packUpdaterMessages.map((message) => (
                                <li key={message.uuid + message.message}>
                                    {message.message}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className={"flex flex-col gap-4 grow"}>
                        {updatedPacks.length + pendingCount > 0 && (
                            <button type={"button"} className={"nextButton"} disabled={isDownloading} onMouseDown={async () => {
                                setIsDownloading(true)
                                for (const pack of updatedPacks) {
                                    const blobUrl = URL.createObjectURL(pack.updatedPack);
                                    const a = document.createElement('a');
                                    a.href = blobUrl; // TODO -> handle this cleaner
                                    a.download = pack.updatedPackName
                                    a.click();
                                    setUpdatedPacks(set => set.filter(iteration => iteration !== pack));
                                    setPackUpdaterMessages(current => current.filter(iteration => iteration.uuid !== pack.uuid));
                                    await new Promise(res => setTimeout(res, 100)); // TODO -> file-saver ?
                                    URL.revokeObjectURL(blobUrl)
                                }
                                setIsDownloading(false)
                            }}>
                                download {updatedPacks.length}/{updatedPacks.length + pendingCount}
                            </button>
                        )}
                        <ol className={"font-[family-name:var(--font-geist-mono)]"} reversed>
                            {updatedPacks.map((pack) => (
                                <li key={pack.updatedPackName}>
                                    <a href={URL.createObjectURL(pack.updatedPack)} download={pack.updatedPackName}
                                       style={{color: 'blue', textDecoration: 'underline'}} onClick={e => {
                                           // if (!clickedUpdatedPacksUrls.has(href)) {
                                           //     // SUPABASE.from("packupdater_cache")
                                           //     //     .insert([{ name: , pack_names: [pack.updatedPackName]}]); TODO gut all this
                                           //     setClickedUpdatedPacksUrls(set => set.add(href));
                                           // }
                                           setUpdatedPacks(set => set.filter(iteration => iteration !== pack));
                                           setPackUpdaterMessages(current => current.filter(iteration => iteration.uuid !== pack.uuid)); // TODO -> method-ize this
                                           const {href} = e.currentTarget // currentTarget is null once the handler returns
                                           setTimeout(() => URL.revokeObjectURL(href), 2000) // TODO ? also 100 is probably enough
                                    }}>
                                        {pack.updatedPackName}
                                    </a>
                                </li>
                            ))}
                        </ol>
                        {/*TODO -> just make this a link to the bucket*/}
                    </div>
                </div>
            </form>
            {/*<ol>*/}
            {/*    {history.map(data => (*/}
            {/*        <li key={data.id}>{data.name} converted {data.pack_names}</li>*/}
            {/*    ))}*/}
            {/*</ol>TODO */}
        </div>
    )
}

function getText(formData: FormData, name: string) {
    const value = formData.get(name)
    return typeof value === "string" ? value : ""
}

function handleCheckboxHiddenVanillaDiv(divId: string, e: ChangeEvent<HTMLInputElement>) {
    const div = document.getElementById(divId);
    if (div)
        div.hidden = !e.target.checked;
}