import { Outlet } from "react-router-dom";
import Header from "./header";
import Footer from "./footer";
function InfluencerLayout(){
    return(
        <div className="min-h-screen flex flex-col">
            <Header />
            <main className="flex-grow bg-[#F8F8F8]">
                <Outlet />
            </main>
            <Footer />
        </div>
    );
}
export default InfluencerLayout;
