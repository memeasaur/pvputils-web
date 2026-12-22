import Page from "@/app/[connection]/page";

export default function Home() {
    return <Page params={Promise.resolve({ connection: "" })}/>
}