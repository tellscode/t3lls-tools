import Head from 'next/head'

import Header from '../components/multi purpose/header'
import Footer from '../components/multi purpose/footer'
import CommitCreator from '../components/CommitCreator/commit'

export default function Home() {

    return (
        <div className="pageShell">
            <Head>
                <title>t3lls | Commit Creator</title>
                <link rel="icon" href="https://t3lls.com/data/media/t3.ico" />
            </Head>

            <Header title="Commit Creator" />
            <CommitCreator />

            <Footer left="t3lls / commit studio" right="local command" />
        </div>
    )

}