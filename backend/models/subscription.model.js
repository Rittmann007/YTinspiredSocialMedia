const mongoose = require("mongoose")

// how subcription model works
// if we have some subscriber - a,b,c,d
// and some channels - p,q,r,s
// if a subscribes p -[subscriber:a , channel:p] this document will be created
// if b subscribes p -[subscriber:b , channel:p] this document will be created
// if c subscribes q -[subscriber:c , channel:q] this document will be created
// if d subscribes r -[subscriber:d , channel:r] this document will be created
// if d subscribes s -[subscriber:d , channel:s] this document will be created
// so if we want to find subscribers of channel p
// then we just have to count the documents where - channel:p
// same for each subscriber for knowing how many channels they subscribed
const subscriptionSchema = new mongoose.Schema({
  subscriber: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user"
  },
  channel: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user"
}

},{timestamps: true})

const subscription = mongoose.model("subscription",subscriptionSchema)

module.exports = subscription