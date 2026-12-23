import mongoose from "mongoose";

//  Central mongoose instance. Application code imports this instead of the
//  raw package so query/global options stay consistent everywhere.
mongoose.set("strictQuery", true);

export { mongoose };
