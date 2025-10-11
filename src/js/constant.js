// constants.js

class Constants  { 
    static OFFERINGS_DETAILS_KEY = "OfferingDetails"
    static FAMILY_CREDENTIALS_KEY = "Credentials"
    static FIELDS =  ['SWAST', 'ISTAV', 'ACHAR', 'DAKSH', 'SANGA', 'RITWI', 'PRONA', 'ANAND', 'SRIMN']
}

const PaymentGateway = {
    NTTDATA : "nttdata",
    BILLDESK : "billdesk"
}

class Selector {
    static fc = 'txt_mem_key'
    static pswd = 'pwd_mem_passwd'
    static name = 'span.mr-2'
    static login_form = '.user'
    static donation_form = '#transform'
    static donation_page_fc = '#memno' // if unable to capture fc at the time of login
    static user_name = "span.mr-2"
    static nttdata_radio_btn = "flexRadioDefault1"
    static billdesk_radio_btn = "flexRadioDefault2"
    static accept_chk_box = "accept_chk"
}

/* 
    Abbreviations 
    cs -> Content Scripts
    fc -> family code
    pswd -> password
*/

