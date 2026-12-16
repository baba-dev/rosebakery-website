// Homepage copy. Every field is flagged; replace placeholders with client-approved text. No relative imports (tests import this file directly).
export type Status='placeholder'|'approved';
export interface Field {text:string;status:Status}
export interface Chapter {kicker:Field;title:Field;body:Field}
export interface HomeContent {
 nav:{story:Field;collection:Field;visit:Field;order:Field};
 hero:{eyebrow:Field;headline:Field[];lede:Field;cta:Field;ctaStory:Field};
 ticker:Field[];
 chapters:{dough:Chapter;fire:Chapter;finish:Chapter};
 prestige:{title:Field;body:Field};
 quotes:Field[];
 collection:{title:Field;lede:Field;cta:Field;soon:Field};
 finale:{title:Field;cta:Field;address:Field};
 visit:{threshold:{eyebrow:Field;headline:[Field,Field];lede:Field;cue:Field};doorOne:{kicker:Field;body:Field};doorTwo:{kicker:Field;body:Field};reach:{title:Field;lede:Field}};
}
export const homeContent:Record<'en'|'ar',HomeContent>={
 "en": {
  "nav": {
   "story": {
    "text": "Story",
    "status": "placeholder"
   },
   "collection": {
    "text": "Collection",
    "status": "placeholder"
   },
   "visit": {
    "text": "Visit",
    "status": "placeholder"
   },
   "order": {
    "text": "Order",
    "status": "placeholder"
   }
  },
  "hero": {
   "eyebrow": {
    "text": "Rose Bakery · Muscat",
    "status": "placeholder"
   },
   "headline": [
    {
     "text": "Muscat's most",
     "status": "placeholder"
    },
    {
     "text": "beautifully",
     "status": "placeholder"
    },
    {
     "text": "baked things.",
     "status": "placeholder"
    }
   ],
   "lede": {
    "text": "Pastries, sambosas and rose lattes, made by hand and wrapped like gifts.",
    "status": "placeholder"
   },
   "cta": {
    "text": "Order on WhatsApp",
    "status": "placeholder"
   },
   "ctaStory": {
    "text": "Follow the story",
    "status": "placeholder"
   }
  },
  "ticker": [
   {
    "text": "Butter croissants",
    "status": "placeholder"
   },
   {
    "text": "Spiced sambosas",
    "status": "placeholder"
   },
   {
    "text": "Rose latte",
    "status": "placeholder"
   },
   {
    "text": "Vanilla cream puffs",
    "status": "placeholder"
   }
  ],
  "chapters": {
   "dough": {
    "kicker": {
     "text": "I · Dough",
     "status": "placeholder"
    },
    "title": {
     "text": "Patience, folded.",
     "status": "placeholder"
    },
    "body": {
     "text": "Long rests, cold butter and hands that know when to stop.",
     "status": "placeholder"
    }
   },
   "fire": {
    "kicker": {
     "text": "II · Fire",
     "status": "placeholder"
    },
    "title": {
     "text": "First light, first tray.",
     "status": "placeholder"
    },
    "body": {
     "text": "The ovens wake before the city does. Gold edges, shattering layers, the sound of a perfect crust.",
     "status": "placeholder"
    }
   },
   "finish": {
    "kicker": {
     "text": "III · Finish",
     "status": "placeholder"
    },
    "title": {
     "text": "Wrapped like a gift.",
     "status": "placeholder"
    },
    "body": {
     "text": "Rose glaze, a ribbon of cream, a box worth keeping.",
     "status": "placeholder"
    }
   }
  },
  "prestige": {
   "title": {
    "text": "Made for people who notice.",
    "status": "placeholder"
   },
   "body": {
    "text": "A small house with devoted regulars. Reserve your box and taste why.",
    "status": "placeholder"
   }
  },
  "quotes": [],
  "collection": {
   "title": {
    "text": "The Collection",
    "status": "placeholder"
   },
   "lede": {
    "text": "Choose your pieces and we will prepare the box. Order on WhatsApp in three taps.",
    "status": "placeholder"
   },
   "cta": {
    "text": "Order on WhatsApp",
    "status": "placeholder"
   },
   "soon": {
    "text": "Ordering opens soon",
    "status": "placeholder"
   }
  },
  "finale": {
   "title": {
    "text": "Taste the rose.",
    "status": "placeholder"
   },
   "cta": {
    "text": "Order on WhatsApp",
    "status": "placeholder"
   },
   "address": {
    "text": "Al Khuwair · Al Qurm",
    "status": "placeholder"
   }
  },
  "visit": {
  "threshold": {
   "eyebrow": {
    "text": "Two branches · Muscat",
    "status": "placeholder"
   },
   "headline": [
    {
     "text": "Visit",
     "status": "placeholder"
    },
    {
     "text": "us.",
     "status": "placeholder"
    }
   ],
   "lede": {
    "text": "Two doors in Muscat. Come in for something fresh from the oven.",
    "status": "placeholder"
   },
   "cue": {
    "text": "Scroll",
    "status": "placeholder"
   }
  },
  "doorOne": {
   "kicker": {
    "text": "Door one",
    "status": "placeholder"
   },
   "body": {
    "text": "Choose your pieces and we will prepare the box.",
    "status": "placeholder"
   }
  },
  "doorTwo": {
   "kicker": {
    "text": "Door two",
    "status": "placeholder"
   },
   "body": {
    "text": "Come by, pick your favourites and take them home.",
    "status": "placeholder"
   }
  },
  "reach": {
   "title": {
    "text": "Say hello.",
    "status": "placeholder"
   },
   "lede": {
    "text": "Message us on WhatsApp, or write to us.",
    "status": "placeholder"
   }
  }
 }
 },
 "ar": {
  "nav": {
   "story": {
    "text": "الحكاية",
    "status": "placeholder"
   },
   "collection": {
    "text": "المجموعة",
    "status": "placeholder"
   },
   "visit": {
    "text": "زورونا",
    "status": "placeholder"
   },
   "order": {
    "text": "اطلب",
    "status": "placeholder"
   }
  },
  "hero": {
   "eyebrow": {
    "text": "روز بيكري · مسقط",
    "status": "placeholder"
   },
   "headline": [
    {
     "text": "أجمل ما يُخبز",
     "status": "placeholder"
    },
    {
     "text": "في مسقط،",
     "status": "placeholder"
    },
    {
     "text": "بحرفةٍ وحب.",
     "status": "placeholder"
    }
   ],
   "lede": {
    "text": "معجنات وسمبوسة ولاتيه الورد، تُصنع يدويًا وتُغلَّف كالهدايا.",
    "status": "placeholder"
   },
   "cta": {
    "text": "اطلب عبر واتساب",
    "status": "placeholder"
   },
   "ctaStory": {
    "text": "تابع الحكاية",
    "status": "placeholder"
   }
  },
  "ticker": [
   {
    "text": "كرواسون بالزبدة",
    "status": "placeholder"
   },
   {
    "text": "سمبوسة متبلة",
    "status": "placeholder"
   },
   {
    "text": "لاتيه الورد",
    "status": "placeholder"
   },
   {
    "text": "بف الكريمة بالفانيلا",
    "status": "placeholder"
   }
  ],
  "chapters": {
   "dough": {
    "kicker": {
     "text": "الأول · العجين",
     "status": "placeholder"
    },
    "title": {
     "text": "صبرٌ مطويّ.",
     "status": "placeholder"
    },
    "body": {
     "text": "راحة طويلة، زبدة باردة، وأيدٍ تعرف متى تتوقف.",
     "status": "placeholder"
    }
   },
   "fire": {
    "kicker": {
     "text": "الثاني · النار",
     "status": "placeholder"
    },
    "title": {
     "text": "أول ضوء، أول صينية.",
     "status": "placeholder"
    },
    "body": {
     "text": "تستيقظ الأفران قبل المدينة. حواف ذهبية، طبقات هشّة، وصوت قشرة مثالية.",
     "status": "placeholder"
    }
   },
   "finish": {
    "kicker": {
     "text": "الثالث · اللمسة الأخيرة",
     "status": "placeholder"
    },
    "title": {
     "text": "مغلّفة كهدية.",
     "status": "placeholder"
    },
    "body": {
     "text": "صقل الورد، شريط من الكريمة، وعلبة تستحق الاحتفاظ بها.",
     "status": "placeholder"
    }
   }
  },
  "prestige": {
   "title": {
    "text": "لمن يلاحظون التفاصيل.",
    "status": "placeholder"
   },
   "body": {
    "text": "دارٌ صغيرة لها روّادها الأوفياء. احجز علبتك وتذوّق السبب.",
    "status": "placeholder"
   }
  },
  "quotes": [],
  "collection": {
   "title": {
    "text": "المجموعة",
    "status": "placeholder"
   },
   "lede": {
    "text": "اختر قطعك ونحن نجهّز العلبة. اطلب عبر واتساب في ثلاث نقرات.",
    "status": "placeholder"
   },
   "cta": {
    "text": "اطلب عبر واتساب",
    "status": "placeholder"
   },
   "soon": {
    "text": "الطلب يبدأ قريبًا",
    "status": "placeholder"
   }
  },
  "finale": {
   "title": {
    "text": "تذوّق الورد.",
    "status": "placeholder"
   },
   "cta": {
    "text": "اطلب عبر واتساب",
    "status": "placeholder"
   },
   "address": {
    "text": "الخويير · القرم",
    "status": "placeholder"
   }
  },
  "visit": {
  "threshold": {
   "eyebrow": {
    "text": "فرعان · مسقط",
    "status": "placeholder"
   },
   "headline": [
    {
     "text": "زوروا",
     "status": "placeholder"
    },
    {
     "text": "مخبزنا.",
     "status": "placeholder"
    }
   ],
   "lede": {
    "text": "بابان في مسقط. تعالوا لشيء طازج من الفرن.",
    "status": "placeholder"
   },
   "cue": {
    "text": "مرّر",
    "status": "placeholder"
   }
  },
  "doorOne": {
   "kicker": {
    "text": "الباب الأول",
    "status": "placeholder"
   },
   "body": {
    "text": "اختاروا قطعكم ونحن نجهّز العلبة.",
    "status": "placeholder"
   }
  },
  "doorTwo": {
   "kicker": {
    "text": "الباب الثاني",
    "status": "placeholder"
   },
   "body": {
    "text": "مرّوا علينا، واختاروا المفضّل لديكم وخذوه معكم.",
    "status": "placeholder"
   }
  },
  "reach": {
   "title": {
    "text": "قولوا مرحبًا.",
    "status": "placeholder"
   },
   "lede": {
    "text": "راسلونا عبر واتساب أو اكتبوا لنا.",
    "status": "placeholder"
   }
  }
 }
 }
} as Record<'en'|'ar',HomeContent>;
const isField=(v:unknown):v is Field=>!!v&&typeof v==='object'&&'text' in (v as object)&&'status' in (v as object);
function walk(v:unknown,path:string,out:{id:string;field:Field}[]){
 if(isField(v)){out.push({id:path,field:v});return}
 if(Array.isArray(v)){v.forEach((x,i)=>walk(x,path?path+'.'+i:String(i),out));return}
 if(v&&typeof v==='object')for(const [k,x] of Object.entries(v))walk(x,path?path+'.'+k:k,out);
}
export function placeholderFields():{id:string;locale:'en'|'ar';text:string}[]{
 const out:{id:string;locale:'en'|'ar';text:string}[]=[];
 for(const locale of ['en','ar'] as const){const found:{id:string;field:Field}[]=[];walk(homeContent[locale],'',found);for(const {id,field} of found)if(field.status==='placeholder')out.push({id,locale,text:field.text})}
 return out;
}
