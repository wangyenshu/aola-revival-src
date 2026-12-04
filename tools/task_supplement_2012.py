"""Writes tools/data/task-supplement-2012.json: the 2010–12 异空间 main quests, area by area (比特区 first).

Lines marked R("…") are the real ones, word for word: 百田's walkthrough screenshots of 27 and 28 February 2012 and
4399's walkthrough videos of 2011–12 (v.4399pk.com/aolaxing: 机甲勇士, 混乱的数码城, 奇怪的机械工厂 (1)–(3), 小依舞的梦想,
奥拉星反击战, 潜入达斯特要塞，再遇菲莉, 奥拉大决战, 海文花园's ten, 寻找变色蜥蜴, 雷鸣大陆's five, 艺术之都's three,
发明岛's four, 突如其来的袭击和突击队任务, and those of 2011's side quests). Lines marked P("…") are those whose words are
lost: the task panel's text for the step (taskpanel/tp<quest>), word for word, with an OK button. Lines marked D("…")
are an NPC's own default line in the January 2013 client, used where a quest is reported to an NPC whom no video shows.
"""
import json, sys
from xml.sax.saxutils import quoteattr

OUT = sys.argv[1] if len(sys.argv) > 1 else "tools/data/task-supplement-2012.json"
REAL = []


def R(s):
    if s not in REAL:
        REAL.append(s)
    return s


PANEL = []


def P(s):
    """A line whose words are lost: the task panel's text for the step (taskpanel/tp<quest>), word for word."""
    PANEL.append(s)
    return s


DEFAULT = []


def D(s):
    """An NPC's own default line in the January 2013 client (task/tasknpcdefine NpcDefaultTalk), word for word."""
    DEFAULT.append(s)
    return s


# The one word not taken from the game or its videos: the button of a line given by P() (a plain acknowledgement).
OK = "好的。"
# The game's orange for names and places in a line (its talks' <font color='#FF6600'>).
O = "<font color='#FF6600'>"
C = "</font>"
# 麦哲伦's and 亚瑟's greetings of the time (4399's video 奥拉大决战, January 2012); a quest's own button follows, as there.
CHIEF_GREETING = R("小奥拉，你们就是我的家人，是我作为这个星球领袖所最珍视的存在。")
ARTHUR_GREETING = R("光荣的蓝宝骑士，快来参与蓝宝石召集令，抗击达斯特！")


def ch(text, **kw):
    """A choice: text, optional action/taskId/starterId/nextScene, nested (a list of contexts)."""
    return ("choice", text, kw)


def cx(npc, text, *choices, **kw):
    return ("context", npc, text, list(choices), kw)


def xml(*contexts):
    def c_xml(c):
        _, npc, text, choices, kw = c
        attrs = f' npcId="{npc}"' if npc is not None else ""
        attrs += f" str={quoteattr(text)}"
        for k, v in kw.items():
            attrs += f" {k}={quoteattr(str(v))}"
        if not choices:
            return f"<context{attrs}/>"
        return f"<context{attrs}>" + "".join(h_xml(h) for h in choices) + "</context>"

    def h_xml(h):
        _, text, kw = h
        nested = kw.pop("nested", None)
        attrs = f" str={quoteattr(text)}"
        for k, v in kw.items():
            attrs += f" {k}={quoteattr(str(v))}"
        if nested:
            return f"<choice{attrs}>" + "".join(c_xml(c) for c in nested) + "</choice>"
        return f"<choice{attrs}/>"

    return "<config>" + "".join(c_xml(c) for c in contexts) + "</config>"


defines, starters, panels, te, talk, start = {}, {}, {}, [], {}, {}


def quest(qid, name, steps, starter_type, pre, area, panel_scene, step_types=None):
    defines[str(qid)] = [0, ",".join(map(str, steps))]
    for s in steps:
        t = (step_types or {}).get(s, (11, ""))
        defines[str(s)] = [t[0], t[1]]
    starters[str(qid)] = {"type": starter_type, "ext": ",".join(map(str, pre)), "pre": pre, "online": 1, "name": name, "line": 1, "area": area}
    panels[str(qid)] = {"cn": f"mmo.taskpanel.Task{qid}", "fn": f"taskpanel/tp{qid}", "fincn": f"mmo.taskpanel.Task{qid}End", "sc": panel_scene}


def step_panels(qid, ids):
    for s in ids:
        panels[str(s)] = {"cn": f"mmo.taskpanel.Task{s}", "fn": f"taskpanel/tp{qid}"}


def scene_row(scene, qid, task_ids, starter_ids=()):
    te.append({"scene": scene, "file": f"taskext/task{qid}", "cls": f"mmo.task{qid}.Task{qid}Service",
               "taskIds": list(task_ids), "starterIds": list(starter_ids)})


HELLO, PILI, ROBOT, RUBBISH, BERUTE, NOBEL, DOCTER, SR, CHIEF = 1, 91, 92, 96, 11, 90, 46, 108, 9
CLOCK_GUARD, LANDING, TOWER_GUARD, EVIL_PILI, SUPER_ROBOT, PULUN = 93, 94, 95, 109, 110, 14
# Where a quest is reported to 普伦 or 诺贝尔 and no video shows it: the NPC's own line of the 2013 data
# (task/tasknpcdefine NpcDefaultTalk), then the quest's button, as 麦哲伦 and 亚瑟 do in the videos.
PULUN_GREETING = D("哦！快让我看看你的小HELLO，是不是出什么问题了？")
NOBEL_GREETING = D("if(i.study) i++;")

# ---------------------------------------------------------------- 372 废墟中的机器人
# 4399's videos 机甲勇士 (video_8654, the robot) and 混乱的数码城 (video_8862, the 数码灯): the 2011 robot was hit by the
# 光能脉冲 the player fired at 机甲勇士's chip; in the scripts of December 2012 the robot is clicked to start.
quest(372, "废墟中的机器人", [373, 374, 375, 376, 377, 378, 379, 380], 11, [150], 6, "bite1")
step_panels(372, [373, 374, 375, 376, 377, 378, 379])
scene_row("bite1", 372, [373, 374, 375, 376, 377, 379, 380], [372])
scene_row("yabistudy", 372, [378])
scene_row("bite2", 372, [380])
start["91_372_bite1"] = xml(cx(HELLO, P("看看小机器人怎么样了。"), ch(R("废墟中的机器人"), starterId=372)))
_n = [cx(HELLO, R("主人小心！你看那边有什么东西过来了。"), ch(R("什么？"), action="rubbishAppear"))]
_n = [cx(ROBOT, R("“霹雳”，哈哈！我就叫霹雳了。"), ch(R("让我帮你恢复原状吧。"), nested=_n))]
_n = [cx(ROBOT, R("果然是比较逊的名字，我喜欢比较威猛，比较帅的，比较受女孩子喜欢的。"), ch(R("那你叫“霹雳”好了。"), nested=_n))]
_n = [cx(ROBOT, R("我喜欢迈克尔杰克逊，跳霹雳舞，还被雷劈过。"), ch(R("不如你叫霹克逊吧？"), nested=_n))]
_n = [cx(ROBOT, R("好啊！如果不是太难听的话，我想我可以勉强接受的。"), ch(R("你都喜欢些什么？"), nested=_n))]
_n = [cx(ROBOT, R("我也知道啊！"), ch(R("不如我给你起个名字吧！"), nested=_n))]
_n = [cx(ROBOT, R("哪里哪里，我的名字不是一般的长。"), ch(R("你也知道啊！"), nested=_n))]
_n = [cx(ROBOT, R("……什么叫一不小心就？我还没有挂掉，请不用担心。")),
      cx(ROBOT, R("我只是被雷劈了一下而已，不小心被主人扔了出来。")),
      cx(HELLO, R("主人，它好可怜！你叫什么名字？")),
      cx(ROBOT, R("我才不可怜！我很快乐！")),
      cx(ROBOT, R("我叫迈克尔杰克逊麦当娜LADYGAGA成龙李连杰甄子丹小南绯雪芭芭拉。"), ch(R("……你的名字真长。"), nested=_n))]
talk["1_373_HelloSay"] = xml(cx(HELLO, R("哇！主人，你看，你把它弄坏啦！这个可怜的机器人被你一不小心就……"),
                                ch(R("我不是故意的。"), nested=_n)))
talk["91_373_BreakingRobotSay"] = xml(cx(PILI, R("真是天妒英才，注定我霹雳要英年早逝，我还没娶老婆呢！"),
                                         ch(R("……看我打败它。"), taskId=373)))
talk["96_374_bite1"] = xml(cx(HELLO, P("保护霹雳，打败垃圾清理机器人。"), ch(OK, action="fightWithRubbishRobot")))
talk["91_374_successFightWithRubbishRobot"] = xml(cx(RUBBISH, R("垃圾清理故障，清理故障，撤离。")),
                                                  cx(PILI, R("看来只有惊，没有险。")),
                                                  cx(HELLO, R("还是快帮帮霹雳，看看怎么能帮它恢复原状吧。"), taskId=374))
talk["9_374_failFightWithRubbishRobot"] = xml(cx(HELLO, P("保护霹雳，打败垃圾清理机器人。"), ch(OK, action="fightWithRubbishRobot")))
talk["91_375_bite1"] = xml(cx(PILI, R("利用的废墟中的各种零件，应该可以帮霹雳恢复原样的。"),
                              ch(R("好，我这就帮你恢复原样。"), action="buildUpBreakingRobot")))
talk["91_375_buidUpBreakingSuccess"] = xml(
    cx(PILI, R("Just Beat It, Beat It, Just Beat It, Beat It……")),
    cx(PILI, R("霹雳重获新生，霹雳初露锋芒，霹雳死而复活，霹雳要以身相许。"),
       ch(R("……你不要胡乱学习语言。"), nested=[cx(PILI, R("言情故事剧情混乱，霹雳不知道该怎么学。"),
           ch(R("……"), nested=[cx(PILI, R("刚才霹雳的霹雳舞是不是很霹雳？霹雳内心激情澎湃，虽然霹雳没有心脏。"),
               ch(R("你知道有关辉之碎片的事吗？"), nested=[cx(PILI, R("居然不夸奖霹雳。辉之碎片，霹雳当然知道。"),
                   ch(R("真的？"), nested=[cx(PILI, R("“辉之碎片”。辉，意思为：1.闪射的光彩；2.照耀。之，意思为：1.助词，表示修饰关系；2.代词，代替人或……"),
                       ch(R("停！！！你又不正常了。"), nested=[
                           cx(PILI, R("不对，霹雳的话非常标准，霹雳在按照字典来说话。")),
                           cx(HELLO, R("这个霹雳真有趣。主人，我们快去找辉之碎片吧！")),
                           cx(PILI, R("霹雳想起来，数码塔中有个人厉害的人叫诺贝尔，他发明了霹雳。")),
                           cx(PILI, R("说不定他知道照耀的“辉”，助词的“之”，碎裂的“碎”，一片的“片”。"),
                              ch(R("好，我们这就去数码塔找诺贝尔。"), taskId=375))]))]))]))]))])))
talk["91_376_bite1"] = xml(
    cx(HELLO, R("这个大门好像有古怪，怎么进不去？")),
    cx(PILI, R("嘿！哟！你！抓不到依灵！就无法进去！我们！无法进去！只能呆在这里！哟！哟！只能呆在这里！")),
    cx(HELLO, R("主人，霹雳在提醒我们要抓一只依灵才能够进去。可是依灵在哪里呢？")),
    cx(PILI, R("嘿！哟！想要见依灵，修好数码灯！想要见依灵，修好数码灯！"),
       ch(R("霹雳！你好好说话！"), nested=[
           cx(PILI, R("霹雳RAP听多了。要有依灵在身边跟随，才能进入数码城的大门。")),
           cx(PILI, R("霹雳知道依灵只有在数码灯亮的时候才出现，不过现在的数码灯坏掉了。")),
           cx(HELLO, R("我们拿着坏掉的数码灯去亚比研究中心找贝鲁特吧！他一定有办法。"),
              ch(R("要是有分身就好了，不用来回跑。"), nested=[
                  cx(PILI, R("嘿！哟！霹雳是忍者！霹-雳-分-身-术！分——身——！咦？？居然没有变化。"),
                     ch(R("唉，我们还是老老实实地带着数码灯去找贝鲁特吧！"), taskId=376))]))])))
talk["91_377_bite1"] = xml(cx(PILI, R("霹雳知道，数码灯亮起就可以看见依灵。")))
talk["11_378_yabistudy"] = xml(
    cx(BERUTE, R("看到你来，我就知道你有事要找我帮忙，有什么事你说吧！")),
    cx(HELLO, R("我们想要抓依灵，可是数码灯坏掉了，我们见不到依灵。")),
    cx(BERUTE, R("像我这样的智者，修灯虽然是有点大材小用，不过我还是帮你一下吧。"),
       ch(R("谢谢！"), nested=[
           cx(BERUTE, R("这个数码灯应该可以把化作数据流的亚比依灵显现出来，而且，应该有一个灯柱是安装这盏灯的。")),
           cx(HELLO, R("你太厉害了。")),
           cx(BERUTE, R("像我这样的智者，是不需要语言来称赞的。数码灯修好了，你拿去吧。"),
              ch(R("谢谢！去安装数码灯喽！"), taskId=378))])))
talk["1_379_onClickPole"] = xml(
    cx(HELLO, R("主人，你看，依灵出现了，快捉住他们吧！")),
    cx(PILI, R("捉住依灵！咦？奇怪的钟声。咦？霹雳的思维有点混乱！呀！我想大概是数码钟出问题了。")),
    cx(PILI, R("捉住依灵，霹雳知道，只要依灵跟随在身边，就可以进入大门了。"), ch(R("好！马上捉一只依灵。"), taskId=379)))
talk["91_379_bite1"] = xml(cx(PILI, R("霹雳知道，数码灯亮起就可以看见依灵。")))
talk["91_380_bite1"] = xml(cx(PILI, R("捉住依灵，霹雳知道，只要依灵跟随在身边，就可以进入大门了。")))

# ---------------------------------------------------------------- 382 混乱的数码城
# 4399's video 混乱的数码城，比特区任务 (video_8862).
quest(382, "混乱的数码城", [383, 384, 385, 386, 387, 388, 389, 390], 12, [372], 6, "bite2")
step_panels(382, [383, 384, 385, 386, 387, 388, 389, 390])
scene_row("bite2", 382, [383, 384, 385, 386, 387, 388, 389])
scene_row("bite3", 382, [390])
talk["91_383_bite2"] = xml(cx(PILI, R("钟声，数码钟，啊！霹雳好混乱。我是谁？对了！我是小奥拉。你是谁？对了！你是霹雳。"),
                              action="383_ShowMovie"))
talk["1_383_touchwatch"] = xml(cx(HELLO, R("主人，你看霹雳它手舞足蹈胡言乱语的，好像脑子坏掉了啊！"),
    ch(R("一定是受了数码钟的影响。"), nested=[cx(HELLO, R("主人，你看，有亚比来袭击我们了。"),
        ch(R("看我来打败他们。"), taskId=383))])))
talk["93_384_bite2"] = xml(cx(HELLO, P("打败守卫数码钟的亚比吧！"), ch(OK, action="384_fight")))
talk["1_384_lost"] = xml(cx(HELLO, P("打败守卫数码钟的亚比吧！"), ch(OK, action="384_fight")))
talk["1_384_manymadyabi"] = xml(cx(HELLO, R("主人，不好，看来这些亚比也都受了数码钟的影响。快想想办法吧。"),
    ch(R("看来数码钟有古怪。"), nested=[cx(HELLO, R("你看数码钟明明应该指示的是3点，但时针却不在3的位置上，而是在3偏4的位置。"),
        ch(R("好！我这就把数码钟的时针调正。"), taskId=384))])))
talk["1_385_naturalwatch"] = xml(cx(HELLO, R("主人，你看，亚比们恢复了正常，都退走了。"), ch(R("是啊！"), action="385_pilidance")))
talk["1_385_afterdance"] = xml(cx(PILI, R("谁？谁走了？谁来进攻我们？不怕！有我霹雳在，霹雳会保护你们的！"),
                                  ch(R("你……"), taskId=385)))
talk["91_385_bite2"] = xml(cx(HELLO, P("数码钟的指针出现异常，试着把钟的指针调节3点。")))
talk["91_386_bite2"] = xml(cx(HELLO, P("数码钟又出现了异常，快查看一下吧。")))
talk["91_387_bite2"] = xml(cx(HELLO, P("快进入数码塔找诺贝尔吧！")))
talk["1_386_timeback"] = xml(cx(HELLO, R("主人你看！数码钟又有变化了。"), ch(R("不好！"), action="386_timenormal")))
talk["1_386_backtothefuture"] = xml(cx(LANDING, R("这个全息图像的时间有限，我只能简短地跟你叙述了。"),
    ch(R("什么？怎么回事？"), nested=[
        cx(LANDING, R("你好！现在，数码城应该还是处于混乱状态。")),
        cx(LANDING, R("其实，数码城所有的亚比都与这数码钟有关。")),
        cx(LANDING, R("不过，由于未知的原因，数码钟的异常导致数码城陷入混乱的状态。")),
        cx(LANDING, R("数码城有一个天才少年诺贝尔，我相信以他的力量一定可以解决数码城混乱的问题。所以我将辉之碎片的钥匙交给了他。")),
        cx(LANDING, R("我相信你，一定可以找到诺贝尔，解决数码城的问题，并帮助奥拉星重新寻回辉之碎片的。"),
           ch(R("我会的。可是……"), nested=[
               cx(PILI, R("刚才的人哪里去了？")),
               cx(HELLO, R("那是图像，不是真人。")),
               cx(PILI, R("霹雳也要变成酷酷的图像。"), ch(R("……事不宜迟！我们快进数码塔找诺贝尔吧。"), taskId=386))]))])))
talk["1_387_touchdoor"] = xml(cx(TOWER_GUARD, R("你不是在数码塔工作的机器人，数码工厂有严重辐射，不得进入。"),
    ch(R("我要进去找诺贝尔。"), nested=[
        cx(TOWER_GUARD, R("你不是在数码塔工作的机器人，无机器人套装，你无法进入数码塔。")),
        cx(HELLO, R("主人，你看，他们俩旁边的箱子里就有套装。")),
        cx(PILI, R("我是机器人，我要进去。")),
        cx(TOWER_GUARD, R("你不是在数码塔工作的机器人，不准进入。"), ch(R("打败你们就能进去了。"), taskId=387))])))
talk["95_388_bite2"] = xml(cx(TOWER_GUARD, R("你不是在数码塔工作的机器人，不准进入。"),
                              ch(R("打败你们就能进去了。"), action="388_fight")))
talk["1_388_lost"] = xml(cx(HELLO, P("快打败守卫，进入数码塔吧。"), ch(OK, action="388_fight")))
talk["1_388_win"] = xml(cx(TOWER_GUARD, R("打败了我们，你们也无法通过机械工厂的。")),
                        cx(HELLO, R("主人，快打开箱子，穿上套装，进入数码塔吧。"),
                           ch(R("好的。"), action="388_ShowArrowTips", taskId=388)))
talk["91_390_bite2"] = xml(cx(HELLO, P("快进入机械工厂吧！")))

# ---------------------------------------------------------------- 401 奇怪的机械工厂
# 4399's videos 奇怪的机械工厂（1）（2）（3） (video_9971, 9974, 9975): of 2011, when 奇怪的机械工厂 ran on to 诺贝尔 and
# the 组装机器人; the scripts of December 2012 give that part to 神奇的霹雳 (418).
quest(401, "奇怪的机械工厂", [402, 403, 404, 405, 406, 432, 407, 408, 409], 12, [382], 6, "bite3",
      {432: (14, "1|125:3")})
step_panels(401, [402, 403, 404, 405, 406, 407, 408, 409])
panels["432"] = {"cn": "mmo.taskpanel.Task406", "fn": "taskpanel/tp401"}
scene_row("bite3", 401, [402, 403, 404, 405, 407, 408, 409])
scene_row("helloschool", 401, [405, 406, 432, 407])
talk["1_402_HelloSay"] = xml(cx(PILI, R("保护霹雳！霹雳好害怕！")),
                             cx(HELLO, R("有鬼呀！主人，HELLO好害怕啊！")),
                             cx(PILI, R("霹……霹霹…霹雳也好怕！怕得霹雳牙齿都发颤了，虽然霹雳没有牙齿。"),
                                ch(R("看我用光能脉冲对付它！"), taskId=402)))
talk["1_403_HelloSay"] = xml(cx(HELLO, R("原来是手下败将SR军团。")),
                             cx(SR, R("SR军团是不可战胜的。"), ch(R("那可要好好看我怎么战胜你们了！"), taskId=403)))
talk["91_402_bite3"] = xml(cx(HELLO, P("进入数码塔找到诺贝尔，解开秘密吧！")))
talk["91_403_bite3"] = xml(cx(HELLO, P("用光能射线对付机械工厂里那道奇怪的红色光芒吧！")))
talk["91_408_bite3"] = xml(cx(HELLO, P("快乘机械工厂的电梯去数码塔顶部找诺贝尔吧！")))
talk["108_404_bite3"] = xml(cx(SR, R("SR军团是不可战胜的。"),
                               ch(R("那可要好好看我怎么战胜你们了！"), action="buildUpTask404")))
talk["108_404_failFightWithSRSolder"] = xml(cx(SR, R("SR军团不可战胜。"),
                                               ch(R("看我打败你。"), action="buildUpTask404"), ch(R("我准备一下。"))))
talk["1_404_HelloSay"] = xml(cx(HELLO, R("主人，不好！你看那个SR战士。"), ch(R("什么？！"), action="buildUpSRSolder")))
talk["108_404_bite3Second"] = xml(cx(SR, R("SR军团不可战胜。"),
    ch(R("看我打败你。"), action="buildUpTask404"),
    ch(R("我们战略性撤退吧！"), nested=[
        cx(HELLO, R("主人，这个SR战士非常古怪，你看它竟然可以自己重新组装起来。")),
        cx(PILI, R("霹雳感应到这里有强大的磁场。")),
        cx(HELLO, R("不如我们去请教一下HELLO学院的普伦博士吧！"), ch(R("好，我们现在就去找普伦博士。"), taskId=404))])))
talk["14_405_helloschool"] = xml(cx(PULUN, PULUN_GREETING, ch("奇怪的机械工厂", taskId=405)))
talk["14_432_helloschool"] = xml(cx(PULUN, R("我在研制一种神奇的武器。不过现在需要三块磁铁块，然后我就可以做一个神奇的武器给你了。"),
                                    ch(R("到哪里去找磁铁块呢?"))))
talk["91_407_bite3"] = xml(cx(PILI, R("装上磁力聚合器的霹雳变得更帅了。")))
talk["108_407_bite3"] = xml(cx(SR, R("SR军团不可战胜。"), ch(R("看我打败你。"), action="buildUpTask407"), ch(R("我准备一下。"))))
talk["1_407_HelloSay"] = xml(cx(HELLO, P("快乘机械工厂的电梯去数码塔顶部找诺贝尔吧！"),
                                ch(OK, action="407_ShowArrowTips", taskId=407)))
talk["1_408_OnClickElevator"] = xml(cx(HELLO, R("主人，这电梯好像需要一组密码才能够解开。")),
                                    cx(PILI, R("MACHINE？上面的数字好像可以从1变换到26，是不是对应字母表上的字母位置呢？"),
                                       ch(R("不知道啊，只能试试看了。"), taskId=408)))
talk["91_409_bite3"] = xml(cx(PILI, R("MACHINE？上面的数字好像可以从1变换到26，是不是对应字母表上的字母位置呢？")))

# ---------------------------------------------------------------- 418 神奇的霹雳
# 419–427 as 4399's video 奇怪的机械工厂（3） (2011); 428–431 have no video: panel texts.
quest(418, "神奇的霹雳", [419, 420, 421, 422, 423, 424, 425, 426, 427, 428, 429, 430, 431], 12, [401], 6, "bite4",
      {420: (101, "10329,1")})
step_panels(418, [419, 420, 421, 422, 423, 424, 425, 426, 427, 428, 429, 430, 431])
scene_row("bite4", 418, [419, 420, 421, 425, 428])
scene_row("bite2", 418, [422, 423, 424, 426, 427, 429])
scene_row("maintown1", 418, [430])
talk["90_419_bite4"] = xml(cx(NOBEL, R("！@#￥%……&*……%￥#"),
    ch(R("他在自言自语什么呢？"), nested=[cx(PILI, R("这就是把霹雳制造出来的人，不过，霹雳以前好像不会思考，直到霹雳被雷劈中。"),
        ch(R("看来他是太过于专注了。"), taskId=419))])))
talk["108_420_bite4"] = xml(cx(HELLO, R("主人！太可怕啦！突然出现这么大的一个SR！"),
                               ch(R("别怕别怕，看我轻松打败它！"), action="420_fight")))
talk["1_420_lost"] = xml(cx(HELLO, P("打败强袭SR战士。"), ch(OK, action="420_fight")))
talk["90_421_bite4"] = xml(cx(NOBEL, R("你们是谁？为什么要打坏我造出的SR战士。"),
    ch(R("你为什么要帮助达斯特军团？"), nested=[
        cx(NOBEL, R("达斯特军团为了维护宇宙的和平，需要一定的实力，所以我帮他们制造了SR军团。")),
        cx(NOBEL, R("而且，达斯特军团支持我的研究，并且在我研究比特区的数码混乱问题时，提供了大量的帮助。")),
        cx(HELLO, R("你被欺骗了，达斯特军团在宇宙中到处做坏事，SR军团也到处伤害无辜的人。")),
        cx(NOBEL, R("真的？")),
        cx(HELLO, R("是啊！绝对是真的，不信你可以到异空间各个星球去问一问啊！")),
        cx(PILI, R("霹雳相信HELLO的话。"), ch(R("对！和平是不需要战争机器来维护的。"), nested=[
            cx(NOBEL, R("我也觉得有点奇怪，只是我太投入于研究中了。")),
            cx(NOBEL, R("说起来，好像每次达斯特人到此，数码城的数据乱流就会变得更加严重。")),
            cx(NOBEL, R("说起来，达斯特军团刚刚走，还带走了我最新研究出的机器人和芯片。")),
            cx(NOBEL, R("达斯特军团，这样你们一定要赶快追上他们，他们手上的芯片很危险。"),
               ch(R("好！我这就去找回达斯特军团。"), taskId=421))]))])))
talk["46_422_bite2"] = xml(cx(DOCTER, R("哈哈哈！小奥拉，我们又见面了。不小心被你发现了，哈哈哈……"),
    ch(R("一直以来的数码混乱都是你造成的？"), nested=[
        cx(DOCTER, R("当然不只是我，哈哈！我们达斯特军团如此庞大的势力，怎么会就我一个人？"),
           ch(R("这次不会让你再得逞了。"), nested=[
               cx(DOCTER, R("哈哈！强大的芯片已经到手了，就暂且试一下这新研制出的机器人吧。"),
                  ch(R("看你有什么花样。"), action="422_robertAttack"))]))])))
talk["46_422_afterRobertAttack"] = xml(cx(PILI, R("哇！好多霹雳呀！好多霹雳！霹雳快跑之霹雳隐身术。"),
                                          ch(R("霹雳……"), action="422_piliEscape")))
talk["46_422_afterPiliEscape"] = xml(cx(HELLO, R("主人，霹雳逃跑了。"), ch(R("不用怕！看我打败它们。"), taskId=422)))
talk["109_423_bite2"] = xml(cx(HELLO, R("主人，霹雳逃跑了。"), ch(R("不用怕！看我打败它们。"), action="423_fight")))
talk["1_423_lost"] = xml(cx(HELLO, P("原来竟然是达斯特人破坏了比特的安宁，快到数码城打败邪恶霹雳吧！"), ch(OK, action="423_fight")))
talk["1_423_win"] = xml(cx(DOCTER, R("看来这些机器人还没有开发完全，哈哈，不过，不要怕，先激发出你们的潜力吧！"),
                           ch(R("你要做什么？"), action="423_superRobert")))
talk["1_423_afterSuperRobert"] = xml(cx(DOCTER, R("看看吧！这就是芯片的力量。机器人，摧毁比特吧！")),
                                     cx(SUPER_ROBOT, R("是！"), ch(R("不会让你们得逞的！"), taskId=423)))
talk["110_424_bite2"] = xml(cx(SUPER_ROBOT, R("是！"), ch(R("不会让你们得逞的！"), action="424_fight")))
talk["1_424_lost"] = xml(cx(HELLO, R("不好！主人，机器人太强大了，它发狂了。主人，小心！"),
                            ch(R("啊！不好！"), action="424_rescueOfPili")))
talk["1_424_afterRescueOfPili"] = xml(cx(PILI, R("你…你快走，这里有霹雳！霹雳来挡住组装机器人。"),
    ch(R("不行！你打不过它的。"), nested=[cx(PILI, R("霹雳相信你一定有办法赶回来救霹雳的，走吧！霹雳很高兴！霹雳有朋友了！"),
        ch(R("不！我决不能抛弃你！"), nested=[
            cx(PILI, R("霹雳跟你在一起！很高兴！走吧！不然霹雳不会认同你这个伙伴的。快，想办法，来救霹雳。")),
            cx(HELLO, R("主人！你现在打不过组装机器人的。我们快去找诺贝尔想办法吧！"),
               ch(R("霹雳！坚持住！我会来救你的！"), taskId=424))]))])))
talk["90_425_bite4"] = xml(
    cx(NOBEL, R("原来达斯特人真的是宇宙中的邪恶势力，我被他们骗了。")),
    cx(NOBEL, R("不过不要紧，我已经研究出了破解比特数据乱流的方法。")),
    cx(NOBEL, R("你去将这块芯片插入数码钟，可以破解数据乱流并且影响巨型机器人的思维。"),
       ch(R("我这就去。"), nested=[cx(NOBEL, R("等你解决了比特的数据乱流，打败达斯特军团后就来找我吧！我会给你开启辉之碎片的钥匙的。"),
           ch(R("好！我们快去救霹雳。"), taskId=425))])))
talk["1_426_afterClickClock"] = xml(cx(HELLO, R("霹雳！霹雳！可恶的达斯特，可恶的机器人……"),
                                       ch(R("霹雳……"), action="426_memoryOfPili")))
talk["1_426_afterMemoryOfPili"] = xml(cx(HELLO, R("霹雳！我们一定会打败SR军团！你是我们最好的朋友。"),
                                         ch(R("达斯特军团，看我打败你们！"), taskId=426)))
talk["110_427_bite2"] = xml(cx(HELLO, R("霹雳！我们一定会打败SR军团！你是我们最好的朋友。"),
                               ch(R("达斯特军团，看我打败你们！"), action="427_fight")))
talk["1_427_lost"] = xml(cx(HELLO, P("霹雳竟然被……快到数码城打败达斯特军团！打败组装机器人吧！"), ch(OK, action="427_fight")))
talk["1_427_afterDefeatSuperRobert"] = xml(cx(HELLO, R("终于打败组装机器人了，可是，霹雳它…"),
    ch(R("霹雳…"), nested=[cx(HELLO, R("呜呜…HELLO，HELLO好想念霹雳。"),
        ch(R("我也是……"), action="427_ShowNextPanel", taskId=427))])))
talk["90_428_bite4"] = xml(cx(NOBEL, NOBEL_GREETING, ch("神奇的霹雳", action="428_piliDance")))
talk["1_428_afterPiliDance"] = xml(cx(NOBEL, R("我相信你们一定会再相见的，这是钥匙，辉之碎片藏在数码钟里面，快去开启它吧！"),
                                      ch(R("霹雳，再见！去取辉之碎片了！"), taskId=428)))
talk["1_429_afterFragmentAppear"] = xml(cx(HELLO, P("又找到了一片辉之碎片，快去传送核心融合奥拉之辉吧！"), ch(OK, taskId=429)))
talk["1_430_afterFragmentMovie"] = xml(cx(HELLO, P("辉之碎片融合成功了，快向司令官麦哲伦报告吧！"), ch(OK, taskId=430)))
talk["9_431_maintown2"] = xml(cx(CHIEF, CHIEF_GREETING, ch(R("神奇的霹雳"), taskId=431)))

# ---------------------------------------------------------------- 392 机甲勇士 (side quest)
# 4399's video 机甲勇士 (video_8654).
JJYS, OSCAR, YIWU = 98, 72, 104
quest(392, "机甲勇士", [393, 394, 395, 396, 397, 398, 399, 400], 11, [382], 6, "bite1")
starters["392"]["line"] = 2
step_panels(392, [393, 394, 395, 396, 397, 398, 399])
scene_row("bite1", 392, [393, 394, 395, 397, 398, 399, 400], [392])
scene_row("yabistudy", 392, [396])
_jjys = R("机甲勇士要服从达斯特人命令，消灭小奥拉。不！机甲勇士不要战争。")
start["98_392_bite1"] = xml(cx(JJYS, _jjys, ch(R("机甲勇士"), starterId=392)))
talk["98_393_bite1"] = xml(cx(JJYS, _jjys, ch(R("先制服机甲勇士再说。"), taskId=393), ch(R("还是先离开这里吧。"))))
talk["98_394_bite1"] = xml(cx(JJYS, _jjys, ch(R("先制服机甲勇士再说。"), action="394_fight"), ch(R("还是先离开这里吧。"))))
talk["98_394_lose"] = xml(cx(JJYS, _jjys, ch(R("先制服机甲勇士再说。"), action="394_fight"), ch(R("还是先离开这里吧。"))))
talk["98_395_bite1"] = xml(cx(JJYS, R("小奥拉，我的思维已经混乱。你呆在这里十分危险，还是快走吧！"),
    ch(R("我会帮助你的。"), nested=[cx(HELLO, R("主人，机甲勇士好像稍微冷静下来了，我们想想办法来帮助它吧！"),
        ch(R("我们带着它一起到亚比研究中心吧！"), nested=[cx(HELLO, R("对！贝鲁特对亚比这么熟悉，它一定会有办法来帮助机甲勇士的。"),
            ch(R("我们这就出发。"), action="395_jjys_dis", taskId=395))]))])))
talk["11_396_yabistudy"] = xml(cx(BERUTE, R("稀有的机械系亚比！？")),
                               cx(BERUTE, R("虽然不是可以经常见到，但我一点都不感觉惊讶。")),
                               cx(HELLO, R("机甲战士的思维出现了混乱，你帮帮它吧！"), ch(R("哇！治疗已经开始了。"), action="396_core_ap")))
talk["11_396_aftermovie1"] = xml(cx(BERUTE, R("竟然有人利用邪恶的病毒芯片来对付亚比，这种事情我绝对不能容忍。")),
                                 cx(HELLO, R("HELLO也绝对不允许有人对亚比做这种邪恶的事情。"),
                                    ch(R("一定是达斯特人做得坏事。"), nested=[cx(HELLO, R("主人，不好！你看，那块黑色的芯片。"),
                                        ch(R("芯片飞起来了。"), action="396_core_dis"))])))
talk["11_396_aftermovie2"] = xml(cx(BERUTE, R("快，销毁那块芯片，不然肯定会有更多的亚比受害。")),
                                 cx(HELLO, R("那块芯片好像朝着比特区飞去了。")),
                                 cx(JJYS, R("让我去销毁那块邪恶的芯片。"), ch(R("我们一起去。"), action="396_jjys_dis", taskId=396)))
talk["98_397_bite1"] = xml(cx(JJYS, R("我刚到这里，那块芯片就不见了。")),
                           cx(HELLO, R("它一定是藏到哪里去了，我们把它找出来吧。"),
                              ch(R("好！"), nested=[cx(HELLO, R("主人，你看，那块黑色芯片在废墟的角落里，使用光能脉冲销毁它。"),
                                  ch(R("看我的！"), action="397_shoot_core", taskId=397))])))
talk["98_398_bite1"] = xml(cx(HELLO, R("主人，你看，那块黑色芯片在废墟的角落里，使用光能脉冲销毁它。"),
                              ch(R("看我的！"), action="397_shoot_core")))
talk["1_398_aftershootcore"] = xml(cx(HELLO, R("太好了，芯片终于被销毁了。"), ch(OK, taskId=398)))
talk["98_399_bite1"] = xml(cx(JJYS, R("是啊！以后它再也不能危害亚比了。"),
    ch(R("为什么你会被植入芯片呢？"), nested=[
        cx(JJYS, R("这里原来并不是一片废墟，几年前达斯特人来挑拨机械和数码系亚比的战争。")),
        cx(JJYS, R("机械与数码系亚比在战争中都受了伤，这时，达斯特人出现，带走了大批亚比。")),
        cx(JJYS, R("我打败了来袭的达斯特人，但是，为了换回我的伙伴，我甘愿让达斯特人对我进行实验。")),
        cx(JJYS, R("结果达斯特人并不遵守承诺，我也被植入芯片。")),
        cx(JJYS, R("以后，我要在这里守护比特区，防止达斯特人的入侵，保护比特区的亚比们。"),
           ch(R("太好了。"), nested=[cx(HELLO, R("可是，机甲勇士你刚刚受到了芯片的侵蚀，身体还没恢复呢。")),
               cx(JJYS, R("哈哈！让你们看看我的实力吧！"), ch(R("太好了。"), action="399_fight"))]))])))
talk["98_399_lose"] = xml(cx(JJYS, R("哈哈！让你们看看我的实力吧！"), ch(R("太好了。"), action="399_fight")))
talk["98_400_bite1"] = xml(cx(JJYS, R("小奥拉，你真厉害！不过，机甲勇士会不断增强自己的实力，保卫比特区！")),
                           cx(HELLO, R("你也非常厉害呢！HELLO相信你一定可以保护好比特区的亚比的。"),
                              ch(R("我们相信你！"), action="400_finish", taskId=400)))

# ---------------------------------------------------------------- 412 小依舞的梦想 (side quest)
# 4399's video 小依舞的梦想 (video_9976; it ends at the first dance).
quest(412, "小依舞的梦想", [413, 414, 415, 416, 417], 11, [382], 6, "bite2",
      {415: (14, "1|55:1,78:1,79:1,87:1,88:1,123:1")})
starters["412"]["line"] = 2
step_panels(412, [413, 414, 416, 417])
panels["415"] = {"cn": "mmo.taskpanel.task412.Task415", "fn": "taskpanel/tp412"}
scene_row("bite2", 412, [413], [412])
scene_row("starland", 412, [416, 417])
start["104_412_bite2"] = xml(cx(YIWU, R("一二三四，二二三四，三二三四……为什么我总是学不会呢？"),
                                ch(R("你在干嘛呀？怎么老是摔倒。"), starterId=412)))
talk["104_413_bite2"] = xml(cx(YIWU, R("小依舞要学会跳芭蕾舞，在闪耀的舞台上尽情旋转，把最美的舞姿带给我的观众！"),
    ch(R("原来你想学跳舞啊。"), nested=[
        cx(YIWU, R("可是……可是……这是不可能的了，我这么笨，怎么学也学不会！")),
        cx(HELLO, R("小依舞，你可别灰心哦！我们奥拉星上可是有星际著名的艺人奥斯卡，他跳舞可厉害了！"),
           ch(R("对呀！我们可以去请他教你。"), nested=[
               cx(YIWU, R("真的吗？真的可以吗？太好了！小依舞的跳舞梦想可以实现了！")),
               cx(HELLO, R("主人！我们带小依舞去流星大陆的星际舞台找奥斯卡吧！"),
                  ch(R("好呀！出发咯！"), action="412_changeview", taskId=413))]))])))
talk["72_414_starland"] = xml(
    cx(OSCAR, R("想要我教这只小亚比跳舞？")),
    cx(OSCAR, R("可没有那么简单，成为我的学生可是要经过很难的考验的。")),
    cx(YIWU, R("只要您愿意教我跳舞，无论什么考验我都一定会努力去达成。")),
    cx(OSCAR, R("分别是索里德区的金块、比特区的数据流、沃尔特区的乌可拉的人鱼之泪、费尔区的摩格的微型火炉、艾夕区的寒冰玉兔的冰冻萝卜、思伍德区的太阳果各一个。")),
    cx(OSCAR, R("收集到这六个物品，就算你通过这个考验了。")),
    cx(YIWU, R("这么多东西，这可怎么办啊！"), ch(R("我们一起去找齐这六个物品吧！"), taskId=414)))
talk["72_415_starland"] = xml(cx(OSCAR, R("收集到这六个物品，就算你通过这个考验了。")))
talk["72_416_starland"] = xml(
    cx(OSCAR, R("看来你真的很有耐心，这么多东西这么快就找齐了。")),
    cx(OSCAR, R("如果我不教你跳舞，大家都会说我太苛刻了呢。")),
    cx(OSCAR, R("所以其他的考验就免了吧。")),
    cx(YIWU, R("哇！真的太感谢奥斯卡老师了！我好高兴！我好高兴！我好高兴啊！")),
    cx(OSCAR, R("别高兴地太早，虽然没有其他考验，但是我教你，你学不会，我也不会教你第二次了。")),
    cx(YIWU, R("无论花多少时间，无论花多少力气，无论要付出多少！")),
    cx(YIWU, R("这个梦想，从来不会改变！一直都不曾动摇！"), ch(R("奥斯卡，小依舞是很认真的！"), nested=[
        cx(OSCAR, R("好，有志气！")),
        cx(OSCAR, R("为了你的梦想，我们开始吧。"), ch(R("小依舞，你可要努力学习哦。"), action="416_startdance", taskId=416))])))
talk["72_417_starland"] = xml(cx(OSCAR, R("为了你的梦想，我们开始吧。"), ch(R("小依舞，你可要努力学习哦。"), action="416_startdance")))
talk["1_417_loss"] = xml(cx(YIWU, R("为什么？为什么我还是做不到？难道我真的没有天分？"), ch(R("小依舞，别忘了你的梦想，要继续努力！"))))
talk["1_417_secceed"] = xml(cx(YIWU, R("无论付出多少，我都要努力实现我跳芭蕾舞的梦想！"), ch(R("小依舞的梦想"), action="417_dance")))


# ================================================================ 海文花园 (area 7): 437, 450, 486, 499, 507
# Walkthroughs 15909, 15910, 15911, 15913, 15915 (27 February 2012); scripts taskext/task437 … task507 of
# February 2012 (game/). Places: haiwen1 天空大陆, haiwen2 晨光大陆, haiwen3 暮光大陆, haiwen4 暮光禁地,
# haiwen5 永恒之瀑. Words: 4399's videos (天空和大地的传说1 and 之2, 天地传说之3时空指针, 天地传说4之切云彩，找古书,
# 大地符文1 and 2, 大地符文3之长老的愤怒, 大地符文之许愿星, 天空大陆的拼图), word for word; the few lines they do not show
# (a 毛毛球 beaten for 天空指针, the 斗篷人's third 亚比, the other choice of the 古书) are the panels' texts.
PREDICTOR, FLYER, PADING, ANGEL, HALUDA, RUNE, CLOAK, BOOK, VICK, BAT = 117, 118, 119, 120, 8, 125, 138, 139, 13, 122

# ---------------------------------------------------------------- 437 天空与大地的传说
quest(437, "天空与大地的传说", [438, 439, 440, 441, 442, 443, 444, 445, 446], 11, [150], 7, "haiwen1",
      {439: (101, "10057,1"), 440: (101, "10054,1")})
step_panels(437, [438, 439, 440, 441, 442, 443, 444, 445, 446])
scene_row("haiwen1", 437, [438, 439, 440, 441, 442, 445, 446], [437])
scene_row("haiwen2", 437, [443])
scene_row("haiwen3", 437, [444])
start["117_437_haiwen1"] = xml(cx(PREDICTOR, R("呀！你是奥拉星的#username#吧！"), ch(R("你怎么知道我的名字？你是？"), nested=[
    cx(PREDICTOR, R("我是谁不重要啊！重要的是我知道你是谁，而且我也知道他们是谁。")),
    cx(PREDICTOR, R("唉……可惜，可惜他们……"), ch(R("他们？"), nested=[
        cx(PREDICTOR, R("是啊！他们，他们本是天空一族与大地一族的后裔，可惜……原本要好的朋友真的要兵戎相见吗？")),
        cx(PREDICTOR, R("啊！！！抓狂啊！！！海文的诅咒难道真的没有办法破解吗？")),
        cx(PREDICTOR, R("我的力量什么时候才能够觉醒啊！我好想帮助他们呀！")),
        cx(PREDICTOR, R("也许，只有传说中的许愿星能够帮助他们了。"), ch(R("唉！你不要再说一些让人摸不到头脑的话了。"), starterId=437))]))])))
talk["117_438_haiwen1"] = xml(cx(PREDICTOR, R("呜呜……我好担心他们，原本是两个好朋友。"),
                                 ch(R("我还没弄清楚状况。"), action="438_waitingForFight")))
talk["1_438_afterWaitingForFight"] = xml(cx(HELLO, R("主人，不好！快！赶快阻止他们，不然他们会两败俱伤的。"),
                                            ch(R("看我来阻止他们！"), action="438_beginFight")))
# The fight with 帕丁's 黑蝠王 starts at the end of this talk (the video); with 安吉儿's 白古丁 after it.
_hello439 = cx(HELLO, R("主人！我相信你！"), ch(R("命运的枷锁需要我们来打破！"), action="439_fight"))
talk["1_438_afterBeginFight"] = xml(cx(PADING, R("战斗是无法避免的，感谢你的帮助，可是，这…诅咒无法避免的。")),
    cx(ANGEL, R("这是背负了天空与大地两族的命运之争，这是我们背负的命运。"), ch(R("我不相信诅咒。"), nested=[
        cx(HELLO, R("对！HELLO也不相信。"), ch(R("如果有诅咒的话就让我来终结吧！"), nested=[
            cx(HELLO, R("主人！我相信你！"), ch(R("命运的枷锁需要我们来打破！"), taskId=438, action="439_fight"))]))])))
talk["119_439_haiwen1"] = xml(_hello439)
talk["1_439_lost"] = xml(_hello439)
_angel440 = cx(ANGEL, R("这是背负了天空与大地两族的命运之争，这是我们背负的命运。"),
               ch(R("命运的枷锁需要我们来打破！"), action="440_fight"))
talk["1_439_win"] = xml(_angel440)
talk["120_440_haiwen1"] = xml(_angel440)
talk["1_440_lost"] = xml(_angel440)
talk["1_440_win"] = xml(cx(PREDICTOR, R("太好了，果然被我猜中了，一定会有一位来自于异星球的勇士，解开诅咒，阻止这场天空与大地之战。"),
                           ch(R("你的预言也太后知后觉了……"), nested=[
    cx(PREDICTOR, R("嘻嘻…后知后觉也比没知觉的要好啊！太好了！战斗终于停止了。")),
    cx(PREDICTOR, R("不知道他们两个刚才有没有受伤。"), ch(R("让我看看他们两个吧！"), action="440_ShowNextTalk"))])))
talk["120_441_haiwen1"] = xml(cx(ANGEL, R("感谢你！你是天空之神派来的使者吗？"), ch(R("使者？我只是来寻找辉之碎片的。"), nested=[
    cx(ANGEL, R("辉之碎片？那一定是十分神奇的东西，只是，不知道它能不能解开海文的诅咒。"), ch(R("海文的诅咒，那是什么？"), nested=[
        cx(ANGEL, R("我和帕丁曾经是最要好的伙伴，如今却变成了不共戴天的仇敌。")),
        cx(ANGEL, R("现在战斗暂时平息了，不过安吉儿希望永远没有战斗。")),
        cx(ANGEL, R(f"#username#，谢谢你！我没事了，你可以去看看{O}帕丁{C}怎么样了。")),
        cx(ANGEL, R("你也不要再留在这块诅咒之地了，这是不祥之地。"),
           ch(R("那我去看看帕丁。"), action="441_angleDisappear", taskId=441))]))])))
talk["119_442_haiwen1"] = xml(cx(PADING, R("安吉儿走了吗？她怎么样了？有没有受伤？伤得重不重？"), ch(R("她没有什么事，她回晨光大陆了。"), nested=[
    cx(PADING, R("哦！她没事，太好了！"), ch(R("你们不是敌人吗？"), nested=[
        cx(PADING, R("唉……海文的诅咒，为什么会有诅咒呢？为什么诅咒会降临在海文花园呢？")),
        cx(PADING, R("哦！不好意思，忘记谢谢你了。"), ch(R("不用客气。"), nested=[
            cx(PADING, R("不过，至少现在不用战斗了，海文花园会有短暂的安宁吗？"), ch(R("只要你努力，一定可以的。"), nested=[
                cx(PADING, R("你说得对，我要努力解开诅咒，改变自己的命运。")),
                cx(PADING, R("我不想再和安吉儿战斗，我一定会找出解决问题的方法的。"),
                   ch(R("要加油哦！"), action="442_partingDisappear"))]))]))]))])))
talk["1_442_afterPartingDisappear"] = xml(cx(HELLO, R("他们究竟是怎么回事呢？")),
    cx(PREDICTOR, R("呀！你还不知道吗？你到了暮光大陆你就会发现，那里的天空和陆地是颠倒的哦！")),
    cx(PREDICTOR, R("天空与陆地颠倒，天空与大地两族的长老都认为这是灾难即将要到来。")),
    cx(PREDICTOR, R("因此海文花园中流传着这样的诅咒，也就是“海文花园的种族只有一个”。")),
    cx(PREDICTOR, R("自此，天空与大地一族开始势不两立，开始发生了争斗。"), ch(R("一定是有人误解了预言。"), nested=[
        cx(PREDICTOR, R("也许只有传说中的许愿星能够解开海文花园的诅咒吧！可是许愿星真的存在吗？"), ch(R("许愿星是什么？"), nested=[
            cx(PREDICTOR, R(f"传说海文花园存在着一颗{O}许愿星{C}，许愿星可以为得到它的人实现一个愿望。")),
            cx(HELLO, R("HELLO也要许愿星，HELLO要有吃不完的零食。")),
            cx(PREDICTOR, R("嗯，可是从来没有人见过许愿星呢。希望你可以见到哦！"), ch(R("如果见不到的话，就由我来解开诅咒吧！"), nested=[
                cx(PREDICTOR, R("呀！希望你能成功哟！")),
                cx(PREDICTOR, R("我要回去休息了，有事情找我的时候就让七色花绽放出美丽的彩虹吧！"),
                   ch(R("七色花绽放出的美丽彩虹？"), taskId=442))]))]))])))
talk["120_443_haiwen2"] = xml(cx(ANGEL, R("#username#，原来是你。真是感谢你的帮助，请问，有什么事情吗？"), ch(R("我是想问问有关海文的诅咒。"), nested=[
    cx(ANGEL, R("海文的诅咒…其实，变化是不久前刚刚开始的，暮光大陆不知道由于什么原因，整个颠倒了过来。")),
    cx(ANGEL, R("你知道吗？当整个大陆颠倒时，是多么的可怕。")),
    cx(ANGEL, R(f"当时，大长老拿出了{O}天空指针{C}，为族人指引方向，天空指针给出了指示，说“海文花园只能存在一个种族”。"), ch(R("一个种族？"), nested=[
        cx(ANGEL, R("是呀！一个种族。当时颠倒是从暮光大陆开始的，所以大家都认为是暮光大陆的上的大地一族给人们带来了灾难。")),
        cx(ANGEL, R("其实，我最不想和帕丁战斗了，帕丁，帕丁他是我最好的朋友啊！"), ch(R("难怪他那么担心你。"), nested=[
            cx(ANGEL, R("真的吗？他真的还是那么关心我吗？"), ch(R("是啊！当你受伤时，他非常担心你呢。"), nested=[
                cx(ANGEL, R("原来是这样。")),
                cx(ANGEL, R(f"非常不好意思，请问你能帮我一个忙吗？能帮我带{O}一封信{C}给帕丁吗？"), ch(R("没问题。"), nested=[
                    cx(ANGEL, R(f"帕丁住在{O}暮光大陆{C}。这封信对我十分重要。希望你能帮我送到。"), ch(R("包在我身上。"), taskId=443))]))]))]))]))])))
talk["119_444_haiwen3"] = xml(cx(PADING, R("#username#，感谢你阻止了我和安吉儿的战斗，不然，不知道会有什么后果。"),
                                 ch(R("举手之劳啦！这是安吉儿给你的信。"), nested=[
    cx(PADING, R(f"快跟我来，我们一起去{O}天空大陆{C}。快来吧！"), ch(R("天空大陆？"), nested=[
        cx(PADING, R("对！天空大陆，这是我和安吉儿的秘密。想见到绚烂彩虹映出的图案吗？快走吧！"),
           ch(R("好！这就去天空大陆。"), taskId=444))]))])))
talk["119_445_haiwen1"] = xml(cx(PADING, R("哈哈！我好高兴！你知道吗？你知道安吉儿说什么吗？")),
    cx(PADING, R("我现在知道，什么海文诅咒，什么天空与大地两族的战争，这些都不重要。"), ch(R("那什么才重要呢？"), nested=[
        cx(PADING, R("是友情！是美好的回忆！是约定好便万年不变的誓言。")),
        cx(PADING, R("是那句“我们要做一辈子的好朋友哦！”。"), ch(R("安吉儿的信中究竟写了什么？"), nested=[
            cx(PADING, R("这是我和安吉儿共同的回忆，信是用特殊的材料制作的，在彩虹的映照下，就会出现特别的影像。")),
            cx(PADING, R(f"你{O}把信放在彩虹下{C}试试看吧！"), ch(R("好的。"), taskId=445))]))])))
talk["119_446_haiwen1"] = xml(cx(PADING, R(f"你{O}把信放在彩虹下{C}试试看吧！"), ch(R("好的。"))))
talk["1_446_afterMemoryMovie"] = xml(cx(PADING, R("我们要做一辈子的好朋友哦！我知道安吉儿和我的战斗也是被迫的。")),
    cx(PADING, R("我一定要解开海文花园的诅咒，我一定要改变我们的命运。"), ch(R("太好了，我会全力帮助你们的！"), nested=[
        cx(PADING, R("谢谢你！可是我对于诅咒的事情知道的也不是很多。该怎么办呢？")),
        cx(HELLO, R(f"找{O}彩虹预言者{C}啊！既然她是预言者，说不定她会知道什么呢。"), ch(R("好，我们问问她吧！"), taskId=446))])))

# ---------------------------------------------------------------- 450 天空指针
quest(450, "天空指针", [451, 452, 453, 454, 455, 456, 457, 458, 459, 460, 461, 462, 463, 464, 465, 466, 467, 468], 12, [437], 7,
      "haiwen1", {460: (14, "1|134:3")})
step_panels(450, [451, 452, 453, 454, 455, 456, 457, 458, 459, 461, 462, 463, 464, 465, 466, 467])
scene_row("haiwen1", 450, [451, 453, 454, 456, 458, 459, 460, 464, 465, 466, 467, 468])
scene_row("haiwen2", 450, [452, 455, 461, 463])
scene_row("haiwen3", 450, [457, 462])
talk["117_451_haiwen1"] = xml(cx(PREDICTOR, R("让我猜猜，嗯…你们应该是想问关于诅咒的事情吧！")),
    cx(PREDICTOR, R("回家去找吧！哈哈！回家去找着线索就对了。"), ch(R("这算什么预言嘛。"), nested=[
        cx(PREDICTOR, R("当然啦！我妈妈说，当预言者呢，就是要高深莫测，要不怎么算是预言者呢？是吧？"), ch(R("……"), nested=[
            cx(PREDICTOR, R("唉…算啦！算啦！我这个人最心软啦！既然你们如此为难，我告诉你关于天空指针的事情吧。")),
            cx(PADING, R("天空指针？")),
            cx(PREDICTOR, R(f"据说，天空一族有一个十分神奇的{O}天空指针{C}，天空一族的族人用它来指引天空一族人民的行动。")),
            cx(PREDICTOR, R("当暮光大陆发生颠倒的时候，天空一族的部落首领用天空指针做出了指示。")),
            cx(PREDICTOR, R("说什么由于有两个部族的存在，才使得天神发怒，大地颠倒。")),
            cx(PREDICTOR, R("天空一族认为是大地一族触怒了天神，所以从此跟大地一族势不两立。"), ch(R("这算什么理由嘛。"), nested=[
                cx(PADING, R("这个天空指针一定有问题，我们去调查一下吧！"), ch(R("好。"), nested=[
                    cx(PREDICTOR, R("天空一族对你们大地一族那么仇恨，你去了会很危险的，回暮光大陆吧，说不定有新发现哟！")),
                    cx(HELLO, R("主人，就让我们去晨光大陆，帕丁回暮光大陆调查吧。")),
                    cx(PADING, R(f"既然这样，我回暮光大陆找线索。你去{O}晨光大陆找安吉儿{C}问问看吧！"),
                       ch(R("好，我现在去晨光大陆找安吉儿。"), taskId=451))]))]))]))])))
talk["120_452_haiwen2"] = xml(cx(ANGEL, R("谢谢你，#username#，不过，请问，帕丁真的要解开海文的诅咒吗？"), ch(R("是啊！帕丁真是很有勇气呢。"), nested=[
    cx(ANGEL, R("不行！")),
    cx(ANGEL, R("不行！不行！不行！绝对不行！"), ch(R("为什么？"), nested=[
        cx(ANGEL, R("想要解开海文花园诅咒的人，会受到更严酷的诅咒。这样做，很危险。"), ch(R("可是，帕丁下了很大的决心呢。"), nested=[
            cx(ANGEL, R("拜托了！请你劝劝帕丁，请他不要这么做。"), ch(R("……哈哈！解开诅咒的任务交给我好了。"), nested=[
                cx(ANGEL, R("你？可是，你也会受到诅咒的啊！不行，这样绝对不行的。")),
                cx(HELLO, R("可不要小看我家主人哦！我家主人是非常厉害的。"), ch(R("是啊！我可是打败过你们两个呢。"), nested=[
                    cx(ANGEL, R("可是……"), ch(R("咦，那个黑影是谁？"), action="BlackShadow"))]))]))]))]))])))
talk["120_452_AfterBlackShadow"] = xml(cx(ANGEL, R("天空指针！不好，天空指针坏掉了。")),
                                       cx(HELLO, R("主人，黑影朝着天空大陆的方向逃跑了。"), ch(R("快追！"), taskId=452)))
_flyer454 = cx(FLYER, R("既然身份暴露了，那你们也走不了了。"), ch(R("看我的厉害。"), action="FightWithFlyingSolder"))
talk["118_453_haiwen1"] = xml(cx(HELLO, R("你们是谁？")),
    cx(FLYER, R("主人告诉我们，让我们绝不能说“我们是达斯特军团”。"), ch(R("看服装就知道。"), taskId=453, nested=[_flyer454])))
talk["118_454_haiwen1"] = xml(_flyer454)
talk["118_454_failFightWithFlyingSolder"] = xml(_flyer454)
talk["118_454_successFightWithFlyingSolder"] = xml(cx(HELLO, R("主人，那个黑影已经跑得无影无踪了。"),
                                                      ch(R("我们问问安吉儿，看看天空指针怎么样了。"), taskId=454)))
talk["120_455_haiwen2"] = xml(cx(ANGEL, R("想不到，天空指针竟然被人破坏了，他们究竟是什么人呢？"), ch(R("哼！可恶的达斯特军团。"), nested=[
    cx(HELLO, R("是啊！达斯特军团是宇宙中的黑恶势力，他们到处搞破坏呢。")),
    cx(ANGEL, R("不过，这样也好，这样的话……")),
    cx(ANGEL, R("帕丁就不需要再为解开诅咒而努力了。帕丁也就不会受到更为严酷的诅咒了。")),
    cx(HELLO, R("可是这样，天空与大地两族就不能重归于好了，你们也不能再相见了啊！"), ch(R("是啊！你真的不希望解开诅咒了吗？"), nested=[
        cx(HELLO, R("放心好了，我和我们家主人一定能够想出办法来的。"), ch(R("我们去找彩虹预言者想想办法吧！"), nested=[
            cx(ANGEL, R("你们一定要小心，如果有什么危险的话，就放弃吧……"), ch(R("我们绝对不会放弃的。"), taskId=455))]))]))])))
talk["117_456_haiwen1"] = xml(cx(PREDICTOR, R("呀！天空指针坏掉了？这下可不好了。")),
    cx(PREDICTOR, R("不对！嘻嘻……其实，对我也没有什么不好啦！跟我没有太大关系啦！")),
    cx(HELLO, R("可是没有天空指针就无法重现天空一族的指示，就无法解开诅咒了。")),
    cx(PREDICTOR, R("还是跟我没有什么关系耶！"), ch(R("你忍心看着两个小伙伴分离吗？"), nested=[
        cx(HELLO, R("是啊！是啊！最好朋友间的决斗是多么残忍的事情啊！HELLO都看不过去了。")),
        cx(PREDICTOR, R("呜呜……你们说得这么惨，人家受不了啦！帮你们就是了。"), ch(R("真的？"), nested=[
            cx(PREDICTOR, R("哈哈！我可是无所不知，无所不能哦！其实天空指针是可以制造出来的。")),
            cx(HELLO, R("太好喽！HELLO就知道，你是个好人。")),
            cx(HELLO, R("不，你是个好神仙。")),
            cx(PREDICTOR, R(f"别拍马屁了，快去{O}暮光大陆{C}找到大地一族的{O}白银圣杯{C}吧！"), ch(R("白银圣杯？"), nested=[
                cx(PREDICTOR, R("如果你不知道的话就去问问帕丁吧，一切都还在我预料之中。")),
                cx(HELLO, R("真不知道你讲得是真的还是假的，为什么恢复天空指针需要大地一族的圣杯呢？")),
                cx(PREDICTOR, R("天机不可泄露！今天话说得太多了，你们快去找圣杯吧！"),
                   ch(R("嗯，还是快去问问帕丁关于圣杯的事情吧。"), taskId=456))]))]))])))
talk["119_457_haiwen3"] = xml(cx(PADING, R("天空指针坏了！？那安吉儿一定非常担心吧！唉……我知道她一定会阻止我的。")),
    cx(HELLO, R("是啊！安吉儿确实是十分担心你呢。不过我们来是问有关白银圣杯的事情的。")),
    cx(PADING, R("哦！白银圣杯，你们怎么知道关于白银圣杯的事情？")),
    cx(HELLO, R("天机不可泄露！")),
    cx(PADING, R("……")),
    cx(PADING, R("圣杯就在我这里，圣杯都会交给大地一族的继任者保管的。可是……"), ch(R("可是什么？"), nested=[
        cx(PADING, R("唉……算了，圣杯，你们，拿去吧！")),
        cx(PADING, R("发生什么事的话，让我来承担好了……"), ch(R("这下可以还原天空指针了。"), nested=[
            cx(PADING, R("如果安吉儿不同意还原天空指针的话，就再回来找我吧。")),
            cx(HELLO, R("你真奇怪啊！安吉儿怎么会不同意呢？HELLO想不通啊！"), ch(R("我们还是先去找预言者恢复指针吧！"), taskId=457))]))])))
talk["117_458_haiwen1"] = xml(cx(PREDICTOR, R("呀！想不到他真的把白银圣杯给你了！"), ch(R("是啊！有什么惊奇的？"), nested=[
    cx(PREDICTOR, R("你不知道吗？这杯子是大地一族的圣物。")),
    cx(PREDICTOR, R("而帕丁作为大地一族的继承人竟然拿杯子去修复仇敌的圣物，这触犯了他们一族的禁忌呀！"), ch(R("这么严重！"), nested=[
        cx(PREDICTOR, R("嗯！是呀！帕丁一定是下了极大的决心，你们要好好努力，解开诅咒啊！"), ch(R("我们会的。"), nested=[
            cx(PREDICTOR, R(f"你们去搜集{O}3根绒羽{C}吧！绒羽可以在{O}毛毛球、绒绒和白古丁{C}身上获得。"),
               ch(R("好！我们这就去找绒羽。"), taskId=458))]))]))])))
# 459 (a 毛毛球 beaten) and 460 (three 绒羽): no video shows a word of them.
talk["117_459_haiwen1"] = xml(cx(HELLO, P("打败一只毛毛球，拿到白色羽毛吧。"), ch(OK)))
talk["117_461_haiwen1"] = xml(cx(PREDICTOR, R("呀！想不到你这么快就搜集齐了。")),
    cx(PREDICTOR, R("这绒羽是用来做天空指针的指针用的，只有天空一族的巧手才能编织出指针。")),
    cx(PREDICTOR, R("可是安吉儿不一定会帮你们的。你去碰碰运气吧！")),
    cx(HELLO, R("安吉儿这么善良，为什么不帮我们呢？HELLO觉得很奇怪。")))
talk["120_461_haiwen2"] = xml(cx(ANGEL, R("什么？帕丁竟然拿出了白银圣杯！"), ch(R("是啊！听说这是有很大风险的。"), nested=[
    cx(ANGEL, R("不！不行！我是不会帮你们编织指针的，你们还是快把白银圣杯还给帕丁吧。")),
    cx(HELLO, R("HELLO越来越不明白了。")),
    cx(HELLO, R("帕丁那么坚定，你却……推三阻四的，哼！HELLO讨厌你。")),
    cx(ANGEL, R("我……你们尽管讨厌我好了。"), ch(R("其实不能怪安吉儿的。"), nested=[
        cx(HELLO, R("主人，安吉儿怎么了？HELLO越来越糊涂了。"), ch(R("很难解释。"), nested=[
            cx(HELLO, R(f"主人，帕丁说过，如果安吉儿不愿意，我们就再去找{O}帕丁{C}吧！"), ch(R("好！我们去找帕丁吧！"), taskId=461))]))]))])))
talk["119_462_haiwen3"] = xml(cx(PADING, R("安吉儿果然不愿意帮忙。")),
    cx(PADING, R("那是因为你不了解她啊！为了不让我遭受更严酷的诅咒，她甘愿自己受委屈。")),
    cx(PADING, R("你拿着这块手帕去找安吉儿，她一定会帮助你们的。"), ch(R("好！我这就去找安吉儿。"), taskId=462)))
talk["120_463_haiwen2"] = xml(cx(ANGEL, R("这…这是我的手帕。"), ch(R("你的手帕？"), action="hankerchiefAppear")))
talk["120_463_afterHankerchiefAppear"] = xml(cx(ANGEL, R("我明白帕丁的决心了。我会和大家一起，解开海文花园的诅咒。")),
    cx(HELLO, R("太好了，让HELLO也一起努力吧！")),
    cx(ANGEL, R("让绒羽变成美丽的指针吧！"), ch(R("哇！"), action="beautifulPointer")))
talk["120_463_faterBeautifulPointer"] = xml(cx(ANGEL, R(f"现在你们可以去找{O}彩虹预言者{C}恢复天空指针了。"),
                                               ch(R("谢谢你！我们这就去找彩虹预言者。"), taskId=463)))
talk["117_464_haiwen1"] = xml(cx(PREDICTOR, R("呀！我叫你去弄什么来的？"), ch(R("是指针。"), nested=[
    cx(PREDICTOR, R("哦！对，指针，美丽的指针！哈哈！其实我记得的，真的，跟你开个玩笑。")),
    cx(PREDICTOR, R("现在，只需要一样物品就可以重新制作出天空指针啦！"), ch(R("什么物品？"), nested=[
        cx(PREDICTOR, R("云彩！"), ch(R("云彩？"), nested=[
            cx(PREDICTOR, R(f"对！就是{O}云彩{C}。首先把云彩切割下来。")),
            cx(PREDICTOR, R("然后把云彩放入白银圣杯中凝结成水滴，再放上绒羽指针，就能重现天空指针啦！"), ch(R("好！我知道了。"), taskId=464))]))]))])))
# Shown by the script as 465 starts: in the video no words, the shooting hints at once (a wordless context, an action).
talk["117_465_haiwen1"] = xml(cx(PREDICTOR, "", action="465_ShootTips"))
talk["117_465_pointerAppear"] = xml(cx(PREDICTOR, R("呀！天空指针终于重现啦！快点开指针，重现预言吧！"),
                                       ch(R("好！"), action="465_ShowAugurAppearMovie")))
talk["117_466_haiwen1"] = xml(cx(PREDICTOR, R("呀！天空一族的预言再次重现了。")),
    cx(PREDICTOR, R("难道安吉儿与帕丁注定是天生的死敌吗？"), ch(R("不！一定是预言被误读了。"), nested=[
        cx(HELLO, R("主人，你看！天空指针又有变化了。"), ch(R("什么？"), action="halfOfBookApper"))])))
_haluda467 = cx(HALUDA, R("我哈鲁达可是今非昔比啦！来看看我最新的飞行战士吧！"), ch(R("来吧！"), action="fightWithHaluda"))
talk["8_466_afterHalfOfBook"] = xml(cx(HALUDA, R("哈哈哈！今天终于到了我宇宙中第二伟大的哈鲁达大人扬眉吐气的时候啦！哈哈！")),
    cx(HALUDA, R("抢到古书，拿走传说中的许愿星，我就可以，嘿嘿，成为达斯特第一大将啦！"), ch(R("古书？"), nested=[
        cx(HALUDA, R("我可不会告诉你天空与大地两族的历史都跟这本古书有关。")),
        cx(HALUDA, R("我哈鲁达可是宇宙中第二聪明的人物，哈哈！"), ch(R("许愿星？"), nested=[
            cx(HALUDA, R("我才不会告诉你古书与传说中能够实现愿望解开诅咒的许愿星有关呢。")),
            cx(HELLO, R("原来是这样，快把古书还回来。")),
            cx(HALUDA, R("我哈鲁达可是今非昔比啦！来看看我最新的飞行战士吧！"), ch(R("来吧！"), taskId=466, action="fightWithHaluda"))]))])))
talk["8_467_haiwen1"] = xml(_haluda467)
talk["8_467_failFightWithHaluda"] = xml(_haluda467)
talk["8_467_successFightWithHaluda"] = xml(cx(HALUDA, R("哎哟！今天肚子疼，不跟你打了。"),
                                              ch(R("理由还真多！"), action="haludaRunAway", taskId=467)))
talk["117_468_haiwen1"] = xml(cx(PREDICTOR, R("呀！你好厉害！这就是传说中能够解开许愿星秘密的古书吧！")),
    cx(PREDICTOR, R("想不到，古书竟然藏在天空指针之中，而且需要雷电的力量才能够打开。"), ch(R("可是怎么只有半本？"), nested=[
        cx(PREDICTOR, R("嘻嘻……另外半本书籍应该在大地一族的帕丁手中呀！"), ch(R("你怎么知道？"), nested=[
            cx(PREDICTOR, R("唉！许愿星应该是存在的吧？不知道你们能不能找到许愿星呢？")),
            cx(HELLO, R("主人，我们去暮光大陆找帕丁吧！"), ch(R("好！我们出发！"), taskId=468))]))])))

# ---------------------------------------------------------------- 486 大地符文
quest(486, "大地符文", [487, 488, 489, 490, 491, 492, 493, 494], 12, [450], 7, "haiwen3")
step_panels(486, [487, 488, 489, 490, 491, 492, 493, 494])
scene_row("haiwen3", 486, [487])
scene_row("haiwen4", 486, [488, 489, 492, 493, 494, 502])  # 502: the rune's questions are talks of step 502
scene_row("haiwen1", 486, [490, 491])
talk["119_487_haiwen3"] = xml(cx(PADING, R("你们也知道了关于古书和许愿星的事情了吗？"), ch(R("嗯，这本古书很有可能和许愿星有关。"), nested=[
    cx(PADING, R("我查阅了很多关于大地一族的历史与传说，并且进入了大地一族的禁地。")),
    cx(PADING, R("在大地一族的禁地中，我发现了古老的大地符文。"), ch(R("古老的大地符文？"), nested=[
        cx(PADING, R("是的，但是符文由强大的亚比守护，受到守护亚比的阻止，关于许愿星的调查也因此停滞了。"), ch(R("让我来帮助你吧！"), nested=[
            cx(PADING, R("好！就让我们一起闯入暮光禁地，解开符文的秘密吧！"), ch(R("我们出发！"), taskId=487))]))]))])))
# The 尖翼蝠 are fought three times in a row (the script's fightRound); a lost fight starts again from the first.
_bat488 = cx(BAT, R("这里是大地一族的禁地，我们守护着大地符文，想要开启符文的话就打败我们吧！"),
             ch(R("好！就让我来打败你们。"), action="fightWithBat"), ch(R("我先准备一下。")))
talk["122_488_haiwen4"] = xml(_bat488)
talk["122_488_failFightWithBat"] = xml(_bat488)
talk["122_488_fightWithBat"] = xml(cx(BAT, R("打败我们三个你就可以开启符文了。"), ch(R("看我打败你们。"), action="fightWithBat")))
talk["119_488_successFithgWithBat"] = xml(cx(PADING, R("#username#，现在我们可以开启大地符文了。"), ch(R("好！现在就开启大地符文。"), taskId=488)))
talk["119_489_haiwen4"] = xml(cx(PADING, R("打开大地符文看看吧！")))
talk["1_489_haiwen3"] = xml(cx(HELLO, R("主人，这符文上的文字好像被厚厚的尘土盖住了。")),
    cx(PADING, R("不像是简单的尘土，这个符文上像是有大地一族的禁制。")),
    cx(HELLO, R("那我们该怎么办呢？")),
    cx(PADING, R(f"我们去问问{O}彩虹预言者{C}吧，说不定她会知道些什么。"), ch(R("好，我们这就去找彩虹预言者。"), taskId=489)))
talk["117_490_haiwen1"] = xml(cx(PREDICTOR, R("呀！难以擦去的灰尘，大地一族的符文禁制？嗯……"), ch(R("怎么样？难道没有办法吗？"), nested=[
    cx(PREDICTOR, R("办法是有啊！不过有点困难。")),
    cx(PADING, R("有什么困难，我们一定会克服的。")),
    cx(PREDICTOR, R("有一个办法，可以擦去大地符文上的灰尘，但是……")),
    cx(PADING, R("但是什么嘛！你就不要吞吞吐吐了，有什么话直说好了。")),
    cx(PREDICTOR, R("擦去这种有禁制的灰尘需要一种叫做“明清之水”的溶剂，然后用绒羽浸蘸“明清之水”就可以擦去灰尘。"),
       ch(R("那只要找到这几样东西就可以啦！"), nested=[
        cx(PREDICTOR, R(f"事情没有这么简单啦！你们先找到合成“明清之水”所需的{O}永恒泉水{C}和{O}夜明砂{C}，以及浸蘸溶剂所需的{O}绒羽{C}吧！")),
        cx(PREDICTOR, R(f"{O}永恒泉水{C}可以在{O}永恒之瀑{C}采集到，{O}夜明砂{C}可以在{O}小鼠蝠、尖翼蝠、黑蝠王{C}身上获得，"
                        f"{O}绒羽{C}可以在{O}毛毛球、绒绒、白古丁{C}身上获得。"), ch(R("好！我这就去搜集。"), taskId=490))]))])))
talk["117_491_haiwen1"] = xml(cx(PREDICTOR, R("呀！太好了！你们搜集到了合成“明清之水”所需要的材料。")),
    cx(PREDICTOR, R("不过，你知道吗？我一直担心的是……")),
    cx(PREDICTOR, R("嗯，其实，只有天空一族才知道“明清之水”的合成方法。")),
    cx(PREDICTOR, R("而且，“明清之水”是绝对禁止给天空一族以外的人使用的，触犯禁忌是会受到天空一族大长老的严重处罚的。"),
       ch(R("安吉儿会帮助我们的。"), nested=[
        cx(PADING, R("不，如果找安吉儿帮忙的话，会连累她的。")),
        cx(HELLO, R("可是那要怎么样才能够合成出“明清之水”，符文与古书的秘密不是解不开了吗？"), ch(R("……"), action="angelAppear"))])))
talk["120_491_angelHelp"] = xml(cx(ANGEL, R("不要担心，我来帮你们合成“明清之水”。")),
    cx(PADING, R("安吉儿你怎么来了？")),
    cx(ANGEL, R("我不能总是让你们冒风险，如果有诅咒的话，我们要一起面对。")),
    cx(PADING, R("不！这么做的话，你一定会受到大长老的惩罚的。我绝对不能让你这么做。")),
    cx(ANGEL, R("没有关系的，只要不让大长老知道就好了。")),
    cx(ANGEL, R("而且如果解开海文花园的诅咒，长老就不会怪罪我了，我们不是要一起打破海文花园的诅咒吗？")),
    cx(PADING, R("可是……")),
    cx(ANGEL, R("嘻嘻…帕丁可不是这么犹豫不决的人哦！快把永恒泉水和夜明砂拿来吧！"), ch(R("永恒泉水和夜明砂在这里。"), action="combineWater")))
talk["120_491_afterWater"] = xml(cx(ANGEL, R("“明清之水”制作完成了，你们快去解开大地符文的禁制吧！")),
    cx(PADING, R("安吉儿，如果大长老要为难你，就来找我。"), ch(R("我们快去解开符文禁制吧！"), taskId=491)))
talk["119_492_haiwen4"] = xml(cx(HELLO, P("在安吉儿的帮助下，终于得到了“明清之水”，快去暮光禁地解开大地符文的禁制吧！"), ch(OK, action="492_OpenSeal")))
talk["1_492_haiwen4"] = xml(cx(HELLO, R("大地符文终于重新开启了，主人，快解开符文的秘密吧！"), ch(R("好！"), taskId=492)))


def quiz(q, right, options, then):
    """A question of 大地符文: the right answer goes on (then: a context, or a choice's keywords); another closes it (the video)."""
    chs = []
    for o in options:
        if o == right:
            chs.append(ch(R(o), **then) if isinstance(then, dict) else ch(R(o), nested=[then]))
        else:
            chs.append(ch(R(o)))
    return cx(RUNE, R(q), *chs)


# The questions as 4399's video 大地符文1 shows them (流星大陆, where the walkthrough's screenshot was read as 流星购物街).
talk["125_502_exam1"] = xml(quiz("彩虹预言者出现的地点是？", "天空大陆。", ["流星大陆。", "暮光大陆。", "天空大陆。", "晨光大陆。"],
                                 quiz("海文花园中哪个地方是颠倒的？", "暮光大陆。", ["暮光大陆。", "晨光大陆。", "天空大陆。", "以上全部。"],
                                      {"action": "exam1Right"})))
talk["125_502_exam2"] = xml(quiz("天空一族长老用来预言灾难到来的物品是什么？", "天空指针。", ["空气指针。", "黑暗指针。", "天空指针。", "光明指针。"],
                                 quiz("天空一族与大地一族战争来源是什么？", "海文花园的诅咒。", ["奥拉星的诅咒。", "彩虹预言者的诅咒。", "天空大陆的诅咒。", "海文花园的诅咒。"],
                                      {"action": "exam2Right"})))
talk["125_502_exam3"] = xml(quiz("大地一族继承者的名字叫什么？", "帕丁。", ["阿拉丁。", "帕丁。", "奥博丁。", "斯伯丁。"], {"action": "exam3Right"}))
talk["1_493_haiwen4"] = xml(cx(HELLO, R("哇！主人，古书终于出现了。快看！另外半本古书出现了啊！"), ch(R("古书终于出现了。"), taskId=493)))
talk["119_494_haiwen4"] = xml(cx(PADING, R("这就是古书的另外一半，快把古书的两个部分合在一起吧！")),
    cx(HELLO, R("是啊！主人，把古书合到一起的话，说不定，许愿星就会出现啦！"), ch(R("我这就把古书合并到一起。"), action="combinetheBooks")))
talk["119_494_afterConbinition"] = xml(cx(PADING, R("怎么？古书没有反应？"), ch(R("是啊！古书中间有一个缺口。"), nested=[
    cx(PADING, R("费了好大的功夫，难道这是一本坏掉的书吗？")),
    cx(HELLO, R(f"这本古书还是有古怪，我们去问问{O}彩虹预言者{C}吧！"), ch(R("好！我们去找彩虹预言者。"), action="removeBooks", taskId=494))])))

# ---------------------------------------------------------------- 499 长老的愤怒
quest(499, "长老的愤怒", [500, 501, 524, 525, 526, 527, 528], 12, [486], 7, "haiwen1")
step_panels(499, [500, 501, 524, 525, 526, 527, 528])
scene_row("haiwen1", 499, [500])
scene_row("haiwen2", 499, [501])
scene_row("haiwen3", 499, [524])
scene_row("haiwen5", 499, [525, 526, 527, 528])
talk["117_500_haiwen1"] = xml(cx(PREDICTOR, R("呀！又来打扰我睡觉，预言者是要休息的呀，要不怎么帮你们预言呢。")),
    cx(PADING, R("对不起，我们是有急事才来找你的。我们找到了古书，可是还是无法打开它。")),
    cx(HELLO, R("古书中间有个大大的缺口，HELLO怀疑古书是不是坏了。")),
    cx(PREDICTOR, R("呀！中间的缺口？让我看看。")),
    cx(PREDICTOR, R("古书不是坏了，而是，缺少了一样东西。")),
    cx(PADING, R("缺少了一样东西？")),
    cx(PREDICTOR, R(f"对！少了{O}开启古书的钥匙{C}。应该是能够匹配古书中间缺口的钥匙。")),
    cx(PADING, R("那我们到哪里去寻找钥匙呢？")),
    cx(PREDICTOR, R("呀！我想不到呀！真是的，怎么会呢？怎么会预言不到古书的位置呢？"), ch(R("难道说古书不存在？"), nested=[
        cx(PREDICTOR, R("有可能是不存在，也有可能是受到了某种力量的影响。")),
        cx(PADING, R("钥匙一定是存在的，虽然大地一族的历史中没有记载，但是，既然有人造出了古书，就一定有他存在的意义。")),
        cx(HELLO, R("大地一族的历史中没有记载，说不定天空一族的有啊！"), ch(R("对！我们去问问安吉儿吧！"), nested=[
            cx(PADING, R("我们大地一族无法进入天空一族的领地，我先回暮光大陆了。"),
               ch(R("好！我先去找安吉儿。"), action="500_changeview", taskId=500))]))])))
# 帕丁's handkerchief in 晨光大陆: the talk of 4399's video 大地符文2 (before 长老的愤怒 came out, it ended there); the
# video of 长老的愤怒 has the HELLO say 咦？怎么安吉儿还没有回来？ [是啊！] once back, then the handkerchief breaks.
talk["1_501_handkerchiefcon1"] = xml(cx(HELLO, R("咦？安吉儿怎么不见了？这是帕丁交给安吉儿的手帕呀！"), ch(R("是啊！安吉儿呢？"), nested=[
    cx(HELLO, R("说不定安吉儿也像帕丁一样去打听有关许愿星的下落了呢。"), ch(R("可是为什么会留下这么重要的手帕呢？"), nested=[
        cx(HELLO, R("手帕很重要吗？HELLO不是很明白，手帕与安吉儿的消失有关系吗？"),
           ch(R("唉…不跟你解释了，我们等安吉儿回来再说吧！"), nested=[
            cx(HELLO, R("咦？怎么安吉儿还没有回来？"), ch(R("是啊！"), action="501_handkerchiefbroken"))]))]))])))
talk["1_501_handkerchiefcon2"] = xml(cx(HELLO, R("啊！主人！安吉儿的手帕怎么突然就碎裂了？"), ch(R("我有不详的预感。"), nested=[
    cx(HELLO, R("对啊！这块手帕上附有神奇的力量，怎么说坏就坏了呢？")),
    cx(HELLO, R("主人，HELLO很担心安吉儿啊！而且安吉儿到底去了哪呢？"),
       ch(R("我们快去找帕丁想想办法。"), action="501_ShowArrowTips", taskId=501))])))
talk["119_524_haiwen3"] = xml(cx(PADING, R("什么？安吉儿不见了？")),
    cx(HELLO, R("是啊！不但安吉儿不见了，而且，那条手帕也无缘无故碎裂掉了。")),
    cx(PADING, R("手帕也碎裂掉了吗？不好！安吉儿一定是出事了，我要去救她。"), ch(R("先冷静一下，安吉儿有可能去哪呢？"), nested=[
        cx(PADING, R("如果安吉儿不在晨光大陆，那她很有可能去了永恒之瀑。")),
        cx(PADING, R(f"在大地与天空一族的传说中，都出现过{O}永恒之瀑{C}，传说，那里有强大的力量。"),
           ch(R("那我们赶快前往永恒之瀑吧！"), taskId=524))])))
talk["138_525_haiwen5"] = xml(cx(CLOAK, R("安吉儿，你帮助了我们的仇敌，触犯了天空一族的禁忌。")),
    cx(CLOAK, R("安吉儿，你让天空指针破损，使得天空一族蒙羞，天神愤怒。")),
    cx(CLOAK, R("说出那半本古书的下落吧！我会请求天神宽恕你。")),
    cx(ANGEL, R("不！就让天神来惩罚我吧！就让海文花园的诅咒降临到我的身上吧！")),
    cx(ANGEL, R("如果用我的牺牲可以换来天空一族的安宁，我愿意承担一切。")),
    cx(PADING, R("不！海文花园的诅咒不是你造成的，你是为了帮助我才会受到惩罚。")),
    cx(PADING, R("我绝不容许你受到伤害！"), ch(R("对！我们绝对不会让你伤害安吉儿的。"), nested=[
        cx(CLOAK, R("大地一族的人居然敢来放肆。")),
        cx(CLOAK, R("不过，安吉儿，我给你一个机会，只要你说出那半本古书的下落，我就请求天神宽恕你。")),
        cx(ANGEL, R("我不会说的，就让天神来惩罚我吧。")),
        cx(CLOAK, R("这么倔强！气死我啦！放火呀！！！"), ch(R("我们要阻止他！"), action="525_saveangel"))])))
talk["0_0_aftersaveangel"] = xml(cx(HELLO, R("主人，快灭火，救出帕丁和安吉儿。"), ch(R("看我冰冻射线的厉害。"), action="readytoshoot")))
talk["138_526_haiwen5"] = xml(cx(CLOAK, R("你们竟然敢破坏天空一族的祭祀，触犯天神。")),
    cx(CLOAK, R("天空一族的子民啊！惩罚这些邪恶的外来者吧！"), ch(R("你才是最邪恶的！"), action="526_beckonyabi")))
talk["138_526_afterbeckon"] = xml(cx(CLOAK, R("哈哈哈！海文花园的的神秘力量果然强大。这下到了我扬眉吐气的时候啦！"),
                                     ch(R("我不会怕你的。"), action="readytofightpets")))
# The 斗篷人's four 亚比 (白古丁, 变色角龙, 黑蝠王, 蝎子王) one after another: what he says before the second and the
# fourth is the video's; before the third and after a lost fight the video shows nothing (the panel's text).
_fight527 = lambda n: cx(HELLO, P("大长老的手下向你发起了进攻，快打败他们吧！"), ch(OK, action=f"readytofight_pet{n}"))
talk["138_527_talk1"] = xml(_fight527(1))
talk["138_527_talk2"] = xml(cx(CLOAK, R("哈哈！打败白古丁算什么，我大长老还有更厉害的亚比在等待你。"), ch(R("我才不怕。"), action="readytofight_pet2")))
talk["138_527_talk3"] = xml(_fight527(3))
talk["138_527_talk4"] = xml(cx(CLOAK, R("嗯……这么多的亚比都被你打败了，我要出必杀啦！出来吧！蝎子王！"),
                               ch(R("你这种邪恶的人是不会得逞的。"), action="readytofight_pet4")))
for n in range(1, 5):
    talk[f"0_0_fightfail_{n}"] = xml(_fight527(n))
talk["1_527_fact"] = xml(cx(HELLO, R("主人，原来是哈鲁达。是大坏蛋哈鲁达在这里捣乱！"), ch(R("又是哈鲁达来捣乱。"), action="factcomeout")))
talk["8_528_haiwen5"] = xml(cx(HALUDA, R("想不到你…你竟然能打败我呼唤出的强大亚比。"), ch(R("你怎么呼唤出的？"), nested=[
    cx(HALUDA, R("我才不会告诉你我因为假扮大长老得到了很多好东西，所以才能呼唤他们呢。")),
    cx(HALUDA, R("不过，#username#，你竟然一次又一次地跟达斯特军团作对，破坏我的好事。"), ch(R("你能做什么好事？"), nested=[
        cx(HALUDA, R("哈哈！我可不会告诉你，如果我得到了古书，找到许愿星，就能实现我哈鲁达伟大的心愿啦！")),
        cx(HALUDA, R("到时，我就可以成为黑元首手下的第一大将，纵横宇宙啦！哈哈哈！"), ch(R("……"), nested=[
            cx(HALUDA, R("冒充天空一族的长老不好玩，说话这么古怪。我要走啦！"), ch(R("你别跑！"), action="badguyescape"))]))]))])))
talk["1_528_afterescape"] = xml(cx(PADING, R("安吉儿你怎么样？有没有受伤？")),
    cx(ANGEL, R("我没事。你知道吗？你刚才扑进火堆来是多么的危险。")),
    cx(PADING, R("现在不是好好的吗？我是你的守护者，保护你是我的职责。")),
    cx(ANGEL, R("帕丁，谢谢你！")),
    cx(PADING, R("这都是我这个守护者应该做的啊！不过还是没有古书钥匙的线索。")),
    cx(ANGEL, R("不要紧，我们一定能够找到钥匙的。")),
    cx(HELLO, R("我们三个人不如分开找看看吧！可能很快就有线索喔！")),
    cx(PADING, R("好主意！我回暮光大陆。")),
    cx(ANGEL, R("我回晨光大陆。HELLO，你真聪明！")),
    cx(HELLO, R("不要夸我，HELLO会不好意思的。"), ch(R("那我跟HELLO去天空大陆喽！"), action="task499end")))

# ---------------------------------------------------------------- 507 许愿星
quest(507, "许愿星", [508, 509, 510, 511, 512, 513, 514, 515, 516, 517, 518, 519, 520, 521, 522], 12, [499], 7, "haiwen1",
      {514: (14, "1|40:30,38:30,161:3")})
step_panels(507, [508, 509, 510, 511, 512, 513, 515, 516, 517, 518, 519, 520, 521, 522])
scene_row("haiwen1", 507, [508, 509, 510, 511])
scene_row("haiwen2", 507, [515])
scene_row("haiwen3", 507, [512, 513, 514, 515])
scene_row("haiwen5", 507, [516, 517, 518, 519, 520])
scene_row("maintown1", 507, [521])
scene_row("maintown2", 507, [522])
talk["8_508_haiwen1"] = xml(cx(HALUDA, R("这次算你走运，我哈鲁达大人今天心情不好，我先走了。"), ch(R("哈鲁达今天这么奇怪。"), action="haludaRunAway")))
talk["1_508_Afterhaluda"] = xml(cx(HELLO, R("主人，哈鲁达好像在寻找着什么，我们也找找看吧。"), ch(R("我们也找找看有什么东西。"), taskId=508)))
talk["1_509_Hello"] = xml(cx(HELLO, R("主人，哈鲁达在找的一定就是这个了。"), ch(R("是一张地图？"), nested=[
    cx(HELLO, R("嗯……可是地图怎么这么混乱呢？这是一幅拼图啊！")),
    cx(HELLO, R("哈鲁达要这个拼图有什么用呢？主人，不如我们把拼图拼好吧！"), ch(R("好！我们把拼图拼好。"), taskId=509))])))
talk["1_510_AfterMaping"] = xml(cx(HELLO, R("呀！地图上画的好像是流星雨呢！")),
    cx(HELLO, R("哈鲁达要这个拼图有什么用呢？"), ch(R("嗯，我也猜不出来。"), nested=[
        cx(HELLO, R(f"不如我们去问问{O}彩虹预言者{C}吧？"), ch(R("好！我们去找彩虹预言者。"), taskId=510))])))
talk["117_511_haiwen1"] = xml(cx(PREDICTOR, R("呀！是要问我有关拼图的事情吗？")),
    cx(HELLO, R("是呀！是呀！")),
    cx(PREDICTOR, R("嗯……这幅地图，好像是属于大地一族的耶！")),
    cx(PREDICTOR, R("不过这地图的年代好像也很久远呢。"), ch(R("你知道这幅地图是做什么用的吗？"), nested=[
        cx(PREDICTOR, R("不知道！你去问问帕丁吧，他是大地一族的继承人，他应该知道的。"), ch(R("那我就去问问帕丁。"), taskId=511))])))
talk["119_512_haiwen3"] = xml(cx(PADING, R("啊！这，这是……")),
    cx(HELLO, R("难道这幅地图很重要吗？")),
    cx(PADING, R("是啊！太好了！这是我一直在找的东西呀！"), ch(R("这是你一直在找的东西？"), taskId=512)))
# 513 is done by the script as the player is in 暮光大陆; 514 opens with this talk and waits for the things.
talk["119_514_haiwen3"] = xml(cx(PADING, R("嗯，对！#username#，你能帮我一个忙吗？"), ch(R("当然可以啦！"), nested=[
    cx(PADING, R(f"你帮我搜集30个费尔区的{O}电火石{C}、30个{O}炎冰{C}、思伍德区部落林地树上的{O}蔓藤{C}3根。")),
    cx(HELLO, R("你要这么多东西做什么用呢？")),
    cx(PADING, R("到时，我一定会给你一个惊喜的。"), ch(R("那我出发了。")))])))
talk["119_515_haiwen3"] = xml(cx(PADING, R("谢谢你，#username#。这下，安吉儿可以看到流星雨了。"), ch(R("流星雨，真的吗？"), nested=[
    cx(PADING, R("嗯，是流星雨。这幅图并不是什么地图，而是流星雨的制造图。")),
    cx(HELLO, R("流星雨的制造图？")),
    cx(PADING, R("是啊！大地一族的传说中，这幅图跟海文花园的宝藏有关，许多人在寻找。")),
    cx(PADING, R("这幅图上记载了制造流星雨的方法，利用你的材料，加上大地一族的力量。")),
    cx(PADING, R("相信安吉儿很快就可以看到流星雨了。"), ch(R("安吉儿？"), nested=[
        cx(PADING, R("嗯，是啊！安吉儿住在晨光大陆，那里没有黑夜，见不到流星雨。")),
        cx(PADING, R("而且，由于天空一族与大地一族的仇恨，安吉儿无法来到暮光大陆，更是无法见到。"), ch(R("让我来帮助你吧！"), nested=[
            cx(PADING, R("谢谢你们！你们能帮我把安吉儿叫到永恒之瀑吗？"), ch(R("没问题！"), nested=[
                cx(PADING, R("嗯……")),
                cx(HELLO, R("有什么问题吗？")),
                cx(PADING, R("嗯……不要对她说流星雨的事情哦！"), ch(R("我明白！")))]))]))]))])))
talk["120_515_haiwen2"] = xml(cx(ANGEL, R("你们找到古书的钥匙了吗？帕丁怎么样，帕丁那儿有没有消息。"), ch(R("大家都没有线索。"), nested=[
    cx(ANGEL, R("不要紧！我们一定可以的，一定可以解开海文花园的诅咒的。")),
    cx(ANGEL, R("那我们一定可以克服更多的困难。")),
    cx(HELLO, R("我们一定可以找到钥匙，找到许愿星的！"), ch(R("我们一起到永恒之瀑去找帕丁商量吧！"), nested=[
        cx(ANGEL, R("那我们一起前往永恒之瀑吧。"), ch(R("好！"), taskId=515))]))])))
talk["120_516_haiwen5"] = xml(cx(ANGEL, R("帕丁呢？")),
    cx(HELLO, R("帕丁应该马上就来了吧！"), ch(R("你们看！"), action="StarShower1")))
talk["120_516_afterStarShower1"] = xml(cx(ANGEL, R("是…是流星呀！")),
    cx(HELLO, R("是啊！是美丽的流星。"), ch(R("嗯，是流星。"), action="pading")))
talk["119_516_afterPadiingAppear"] = xml(cx(PADING, R("赶上了，哈哈！还好，赶上了。")),
    cx(ANGEL, R("帕丁，你看！是流星啊！帕丁！那是你跟我讲过的流星啊！")),
    cx(HELLO, R("帕丁，你怎么弄得这么脏啊！")),
    cx(PADING, R("哈哈！没有关系的。")),
    cx(ANGEL, R("是你制造了美丽的流星雨吗？")),
    cx(HELLO, R("是啊！是啊！还是帕丁让我们去找你的呢。")),
    cx(PADING, R("终于又见到安吉儿的笑容了。"), ch(R("看样帕丁一定吃了不少苦。"), nested=[
        cx(PADING, R("哈哈！没关系的。安吉儿，你看，流星雨真的要来啦！"), ch(R("真的？"), action="starShower2"))])))
talk["119_516_afterStarShower"] = xml(cx(PADING, R("安吉儿，快许下心愿吧！人们说，当遇到流星时，许下心愿，愿望就能成真。")),
    cx(PADING, R("只不过这个流星雨是我制造的……")),
    cx(ANGEL, R("不！要是帕丁的话……愿望一定可以实现的。"), ch(R("对！一定可以实现的。"), action="vowingUnderStarShower")))
talk["1_516_inVowing"] = xml(cx(HELLO, R("主人，你快看！你看！"), ch(R("看什么？"), nested=[
    cx(HELLO, R("那瀑布的后面，有光芒啊！"), ch(R("瀑布？"), action="lightFromWaterfall"))])))
talk["119_516_afterAll"] = xml(cx(PADING, R("难道传说中的宝藏真的存在？那幅图中真的有秘密吗？")),
    cx(ANGEL, R("宝藏和秘密，难道是许愿星即将出现了吗？"), ch(R("让我去看看。"), taskId=516)))
talk["119_517_afterOldBookAppear"] = xml(cx(PADING, R("这是古书的钥匙。"), ch(R("原来钥匙在永恒之瀑的后面。"), nested=[
    cx(HELLO, R("难怪彩虹预言者感觉不到钥匙的存在。")),
    cx(PADING, R("我们快点将古书复原吧！"), ch(R("好！我这就将古书复原。"), taskId=517))])))
talk["139_518_afterOldBookRepaired"] = xml(cx(BOOK, R("想要解开海文花园的诅咒的话，先接受你自己的考验吧！")),
                                           cx(BOOK, R("在永恒之瀑，你要面对的是你真实的自己。"), taskId=518))
talk["139_519_haiwen5"] = xml(cx(BOOK, R("天空与大地一族的战争，你认为谁将会是最终的胜利者呢？")),
    cx(BOOK, R("谁会是最终的胜利者？")),
    cx(BOOK, R("对！记住，要慎重，你的选择机会只有一次。"),
       ch(R("安吉儿的天空一族会胜利。"), action="chooseAngel"), ch(R("帕丁的大地一族会胜利。"), action="choosePading"),
       ch(R("好纠结啊！我还没想好呢。"))))
# The video chooses 天空一族; the other choice's words are lost (the panel's text).
_kalun = cx(BOOK, R("哈哈！那你就来战胜大地一族，见识一下海文花园的诅咒吧！"), ch(R("……可是我不得不选啊！"), action="fightingMotherEarth"))
_caiyu = cx(HELLO, P("谁会是最终的胜利者呢？选择的机会只有一次，你给予古书的答案是什么呢？"), ch(OK, action="fightingHeaven"))
talk["139_519_chooseAngel"] = xml(_kalun)
talk["139_519_fightWithKalunFail"] = xml(_kalun)
talk["139_519_choosePading"] = xml(_caiyu)
talk["139_519_fightWithCaiyuFail"] = xml(_caiyu)
talk["139_519_afterChoiceAndFighting"] = xml(cx(BOOK, R("也许你真的可以解开海文花园的诅咒也说不定。哈哈！看看你的朋友们吧！"),
                                                ch(R("帕丁和安吉儿……"), action="stepIntoWaterfall")))
talk["139_519_afterStepIntoWaterfall"] = xml(cx(BOOK, R("他们已经进入了永恒之瀑，接受真正的考验。"), ch(R("真正的考验？"), nested=[
    cx(BOOK, R("是的，只有敢于在永恒之瀑中战胜你自己训练出的亚比，才能通过考验。")),
    cx(BOOK, R("只有战胜自己，超越自己的人才能够解开海文花园的诅咒。")),
    cx(BOOK, R("进入永恒之瀑，面对自我，接受真实的考验吧！"), ch(R("我知道了，谢谢。"), taskId=519))])))
talk["139_520_fightWithMyselfFail"] = xml(cx(BOOK, R("哈哈哈！我就是你，你就是我，你能打败我吗？你能打败你自己吗？"),
                                             ch(R("我一定会超越自己的。"))))
talk["119_520_afterRainbowAppear"] = xml(cx(PADING, R("啊！是彩虹预言者。")),
    cx(ANGEL, R("竟然是彩虹预言者呀！")),
    cx(HELLO, R("怎么回事？HELLO有点晕了。"), ch(R("……我也有点晕了。"), nested=[
        cx(PREDICTOR, R("我还没有晕哦！我所有的事情都想起来啦！"), ch(R("所有的事情？"), nested=[
            cx(PREDICTOR, R("嗯，是啊！关于海文花园的诅咒，关于天空一族与大地一族的传说。"), ch(R("到底是怎么回事？"), nested=[
                cx(PREDICTOR, R("我终于恢复了我的记忆与力量啦！指引海文花园的天空与大地两族合并是我的使命。")),
                cx(PREDICTOR, R("海文花园的种族本来就只有一个，因为人们心中的相互猜疑与不信任，原本的种族分裂成了天空与大地两个种族。")),
                cx(PREDICTOR, R("为了让两个种族重归于好，每一代的预言者都在不断努力。")),
                cx(PREDICTOR, R("直到今天，我遇到了你们，真是太好了！"), ch(R("你是说海文花园的诅咒解开了吗？"), nested=[
                    cx(PREDICTOR, R("不算是诅咒吧！应该是预言。海文花园只能存在一个种族。")),
                    cx(PREDICTOR, R("其实指的并不是一个种族吞并一个种族，而是两个种族的合并，重归于好啊！")),
                    cx(PADING, R("那为什么暮光大陆会颠倒？")),
                    cx(PREDICTOR, R("呀！那是因为海文花园在异空间中的特殊位置啊！")),
                    cx(PREDICTOR, R("随着海文花园在异空间中位置的变化，海文花园的暮光大陆就会周期性地颠倒呢。")),
                    cx(HELLO, R("那许愿星呢？HELLO的零食呢？")),
                    cx(PREDICTOR, R("这个…这个……")),
                    cx(HELLO, R("哇！！！不要啊！HELLO的愿望泡汤啦！")),
                    cx(PREDICTOR, R("许愿星代表的是希望，代表的是希望与相信的力量。")),
                    cx(PREDICTOR, R("心存希望，并不懈地为之努力，就算是没有许愿星愿望也会成真的！")),
                    cx(PREDICTOR, R("如果没有你们对许愿星的相信以及不懈追求，海文花园还是会被笼罩在诅咒之中吧！")),
                    cx(HELLO, R("那HELLO呢？HELLO的愿望还是要泡汤啦！"), ch(R("我的愿望也落空了。"), nested=[
                        cx(PREDICTOR, R("你帮助帕丁和安吉儿，解开海文花园的诅咒，你们不开心吗？")),
                        cx(PREDICTOR, R("许愿星我倒是没有，不过，奇怪的星星倒是有一颗，送给你们吧！"),
                           ch(R("哇！辉之碎片。"), action="huizhisuipianAppear"))]))]))]))]))])))
talk["1_520_afterHuizhisuipian"] = xml(cx(HELLO, R("HELLO总算没白来，终于找到辉之碎片了。"), ch(R("我们去传送核心融合辉之碎片吧！"), taskId=520)))
talk["13_521_clickAola"] = xml(cx(HELLO, P("辉之碎片融合成功了，快向司令官麦哲伦报告吧！"), ch(OK, taskId=521)))
talk["9_522_maintown2"] = xml(cx(CHIEF, CHIEF_GREETING, ch("许愿星", taskId=522)))


# ---------------------------------------------------------------- 海文花园's side quests (支线): 469, 480
LIZARD, FLUFF, BATLING, SCORPION, SPIKE = 112, 113, 114, 116, 115

# 469 隐藏的变色蜥蜴 (task469, May 2012; walkthrough 16292 of 5 March 2012; words: 4399's video 寻找变色蜥蜴): the
# 变色蜥蜴 of 晨光大陆 bets it can hide; the player finds it three times (on the roof, by the tree, at the fountain),
# then beats it.
quest(469, "隐藏的变色蜥蜴", [470, 471, 472, 473, 474], 11, [150], 7, "haiwen2")
starters["469"]["line"] = 2
step_panels(469, [470, 471, 472, 473, 474])
scene_row("haiwen2", 469, [470, 471, 472, 473, 474], [469])
start["112_469_haiwen2"] = xml(cx(LIZARD, R("哎呀呀，发达咯！发达咯！看你们还敢不敢跟我打赌！"),
                                  ch(R("听说你赌赢了很多宝贝啊！你赌什么呢？"), action="112_469_haiwen2_start", starterId=469)))
talk["112_470_haiwen2"] = xml(cx(LIZARD, R("你是不是要和我赌呀？哎呀呀！又有宝贝送上门咯！"), ch(R("那我还真要和你赌一赌！"), nested=[
    cx(LIZARD, R("很简单，我们来玩捉迷藏，我藏，你来找我。"), ch(R("你确定就这么简单？"), nested=[
        cx(LIZARD, R("哎呀呀，你可别说得太自信。说是打赌，可是要愿赌服输的。"), ch(R("没问题，赢了怎么样？"), nested=[
            cx(LIZARD, R("先说你赢了吧，你赢了当然有奖励啦！")),
            cx(LIZARD, R("要是输了的话，哎呀呀，你可要输送我晶币。")),
            cx(LIZARD, R("我会躲藏三次，找到了就进行下一次，直到三次都找到才算赢。"),
               ch(R("这么简单，那开始吧！"), action="112_470_haiwen2_disappear", taskId=470))]))]))])))
talk["112_471_haiwen2_found"] = xml(cx(LIZARD, R("哎呀呀，居然被你找到了，嘿嘿，进行第二次捉迷藏吧！"),
                                       ch(R("我会很快找到你的！"), action="112_471_haiwen2_disappear", taskId=471)))
talk["112_472_haiwen2_found"] = xml(cx(LIZARD, R("哎呀呀，居然又被你找到了，嘿嘿，进行第三次捉迷藏吧！"),
                                       ch(R("我会很快找到你的！"), action="112_472_haiwen2_disappear", taskId=472)))
talk["112_473_haiwen2_found"] = xml(cx(LIZARD, R("哎呀呀，居然你还是能找到我，怎么可能！"),
                                       ch(R("你不会是要耍赖吧。"), action="112_473_haiwen2_fight", taskId=473)))
_lizard474 = cx(LIZARD, R("我不相信，我要和你大战一场！"), ch(R("还真的耍赖了。"), action="112_474_haiwen2_fightstart"))
talk["112_474_haiwen2"] = xml(_lizard474)
talk["112_474_haiwen2_fail"] = xml(_lizard474)
talk["112_474_haiwen2_success"] = xml(cx(LIZARD, R("哼哼，我居然失败了，捉迷藏输给了你，打仗也输给你，我居然真的失败了！"),
                                         ch(R("哈哈，其实你隐藏得很好啦，不要气馁哦。"), taskId=474)))
for n in (471, 472, 473):
    talk[f"1_{n}_haiwen2"] = xml(cx(HELLO, P("快找找变色蜥蜴藏哪里了。"), ch(OK)))

# 480 毛毛球找伙伴 (task480, September 2010; no walkthrough or video: its words are lost): the 彩虹预言者 asks the
# player to help the shy 毛毛球 find a partner; 小鼠蝠 comes along, 圆尾蝎 is beaten, and in 永恒之瀑 小鼠蝠 becomes
# its partner. The NPCs say their own lines of the 2013 data, HELLO the panels' texts.
quest(480, "毛毛球找伙伴", [481, 482, 483, 484, 485], 11, [150], 7, "haiwen3")
starters["480"]["line"] = 2
step_panels(480, [481, 482, 483, 484, 485])
scene_row("haiwen3", 480, [482], [480])
scene_row("haiwen1", 480, [481])
scene_row("haiwen4", 480, [483, 484])
scene_row("haiwen5", 480, [485])
FLUFF_LINE = D("我想要找到一个知心的伙伴，陪我一同去旅行。")
start["113_480_haiwen3"] = xml(cx(FLUFF, FLUFF_LINE, ch("毛毛球找伙伴", nested=[
    cx(HELLO, P("毛毛球想要找一位知心的伙伴陪它以后一起去旅行，由于毛毛球很害羞，所以彩虹预言者希望你能帮助毛毛球一起寻找它旅行的伙伴，快去找彩虹预言者吧！毛毛球等着你呢！"),
       ch(OK, starterId=480))])))
talk["117_481_haiwen1"] = xml(cx(PREDICTOR, D("(*^__^*) 嘻嘻……我知道你的过去和未来，不过，我可不会轻易告诉你哦！"),
                                 ch("毛毛球找伙伴", action="480_appear")))
talk["1_481_continue"] = xml(cx(FLUFF, FLUFF_LINE, ch(OK, action="481_mouse")))
talk["114_481_continue2"] = xml(cx(BATLING, D("毛毛球最喜欢吃蒲公英，而我最喜欢收集蒲公英给毛毛球。")),
                                cx(HELLO, P("带毛毛球到暮光大陆看看吧。"), ch(OK, taskId=481)))
talk["115_482_haiwen3"] = xml(cx(SPIKE, D("我喜欢打赌，我喜欢捉迷藏，不过我最喜欢的还是金灿灿的宝贝。")),
                              cx(HELLO, P("带毛毛球到暮光禁地看看吧。"), ch(OK, taskId=482)))
talk["113_482_haiwen3"] = xml(cx(FLUFF, FLUFF_LINE))
talk["113_483_haiwen4"] = xml(cx(FLUFF, FLUFF_LINE), cx(HELLO, P("带毛毛球到暮光禁地看看吧。"), ch(OK, taskId=483)))
_scorpion = cx(SCORPION, D("我可是决斗的高手。"), ch("毛毛球找伙伴", action="484_fight"))
talk["116_484_haiwen4"] = xml(_scorpion)
talk["116_484_lose"] = xml(_scorpion)
talk["116_484_win"] = xml(cx(HELLO, P("带毛毛球到永恒之瀑看看吧。"), ch(OK)))
talk["113_485_haiwen5"] = xml(cx(FLUFF, FLUFF_LINE, ch(OK, action="485_appear")))
talk["1_485_continue"] = xml(cx(HELLO, P("带毛毛球到永恒之瀑看看吧。"), ch(OK, action="485_fly")))
talk["114_485_continue2"] = xml(cx(BATLING, D("毛毛球最喜欢吃蒲公英，而我最喜欢收集蒲公英给毛毛球。"), ch(OK, taskId=485)))


# ================================================================ 雷鸣大陆 (area 8): 590, 598, 615, 625, 640, 650
# Words: 4399's walkthrough videos (October 2012) 无敌的神秘机器, 从天而降的来客, 摧毁雷霆光罩 (with 争分夺秒的营救),
# 执着的托尔索 and 终结雷霆光罩; the walkthroughs 15916 … 15922 (27 February 2012) for the rest. Scripts taskext/task590 …
# task650 (game/). Places: leiming1 雷鸣海滨, leiming2 雷鸣平原, leiming3 雷鸣山丘, leiming4 雷鸣悬崖; yabistudy 亚比研究中心.
ET, REAL_ET, TORSO, KAPS, GULIDE, GUERDE, FEILI, BERUT = 149, 155, 150, 19, 54, 50, 66, 11

# ---------------------------------------------------------------- 590 无敌的神秘机器
quest(590, "无敌的神秘机器", [591, 592, 593, 594, 595, 596, 597], 11, [150], 8, "leiming1",
      {593: (14, "1|122:20,124:1,125:3")})
step_panels(590, [591, 592, 593, 595, 596, 597])
scene_row("leiming1", 590, [591, 592], [590])
scene_row("leiming3", 590, [593, 594, 595, 596, 597])
start["149_590_leiming1"] = xml(cx(ET, R("哎哟哟，这是怎么回事！这只亮闪闪的电系亚比太可怕了，胡乱滚来滚去！")),
                                cx(HELLO, R("主人！那个人好像遇到了很麻烦的事情呢！"), starterId=590))
_et591 = cx(HELLO, R("哈哈！原来是被电系的小亚比欺负呀！主人我们帮帮他吧！"), ch(R("别怕别怕，我来救你！"), action="fightWithLightening"))
talk["149_591_leiming1"] = xml(cx(ET, R("电死我了！你你你……快帮帮我呀！")),
    cx(HELLO, R("哈哈！原来是被电系的小亚比欺负呀！主人我们帮帮他吧！"), ch(R("别怕别怕，我来救你！"), action="fightWithLightening", taskId=591)))
talk["149_592_leiming1"] = xml(_et591)
talk["149_592_fail"] = xml(_et591)
talk["149_592_fightWin"] = xml(cx(ET, R("哟呵呵！看你还敢不敢来电我！"), ch(R("它也不过是一时调皮呀。"), nested=[
    cx(ET, R("嗯？……哼哈哈，辉之碎片呀！没听说过。")),
    cx(ET, R("既然你是这么响当当的一个大英雄，帮帮帅帅的我一个小小的忙吧？"), ch(R("我最乐于助人了！说吧！有什么事？"), nested=[
        cx(ET, R("嘿哟哟！就知道你是个乐于助人的大英雄了。我这点小小的事情可难不倒你的！")),
        cx(ET, R("我可是鼎鼎大名的研究员ET！"), ch(R("ET？外星人？英语老师？英文字母？"), nested=[
            cx(ET, R("什么呀！真是没常识！是电系亚比研究员！"), ch(R("原来这是常识呀。"), nested=[
                cx(ET, R(f"我现在正在研究创造一个非常神秘的华丽丽的机器——{O}雷霆光罩{C}！")),
                cx(ET, R("静悄悄地告诉你，那可是相当厉害的！"), ch(R("哦？这么神奇？用来做什么的？"), nested=[
                    cx(ET, R("是用来……拯救全宇宙的！"), ch(R("哇塞！全宇宙！！！"), nested=[
                        cx(ET, R("呃……它可以……可以无限扩展亚比的能力，可以让亚比四级进化！五级进化！六级进化！七级……总之就是响当当的非常非常的厉害就对了！"),
                           ch(R("哇塞！如果我告诉贝鲁特这个消息，他一定会超级高兴的！"), nested=[
                            cx(ET, R("嘿哟哟！没错没错！我们快点一起努力制造这个无敌的机器出来吧！"), ch(R("嗯嗯！那我能帮上什么忙呢？"), nested=[
                                cx(ET, R(f"嗯……让我想想……你帮我收集{O}20块比特区的S金属、1块比特区的S合金、3块比特区铁甲盼盼或铁甲卫士的磁铁块{C}。")),
                                cx(ET, R("哟呵呵！大概就这样吧，我想对你这个响当当的大英雄来说那是一点点的难度都没有啊！"),
                                   ch(R("既然你这样说，我也只能心甘情愿去找啦！"), action="592_showArrow", taskId=592))]))]))]))]))]))]))]))])))
talk["149_593_leiming3"] = xml(cx(HELLO, P("研究员ET似乎还有求于你，去雷鸣山丘看看吧。"), ch(OK)))
talk["149_594_leiming3"] = xml(cx(ET, R("酷帅帅的我就知道，你一定能很快找齐这些材料的！"), ch(R("小意思啦……我经常要帮别人收集很多材料的。"), nested=[
    cx(ET, R("嘿哟哟，我的神秘机器就要华丽丽地出现啦！")),
    cx(ET, R("女士们！先生们！拭目以待吧！"), ch(R("哇！在哪里？在哪里？"), action="makingMachine", taskId=594))])))
talk["149_595_leiming3"] = xml(cx(ET, R("真是讨厌厌，这些零件真不听话！气死我了！")),
    cx(ET, R("哎哟哟，我不能生气，生气会容易变老的，我美丽的……帅气的容颜啊！"), ch(R("这……就是传说中的超级无敌的机器？"), nested=[
        cx(HELLO, R("主人！好像就是几块破铜烂铁哦！我们遇上笨笨的研究员了。"), action="595_nextTalk", taskId=595)])))
talk["149_596_leiming3"] = xml(cx(ET, R("嘿哟哟！这个差那么一点点就是宇宙无敌的雷霆光罩了，快快帮我组装起来吧！"),
                                 ch(R("为什么又是我！好像你才是研究员吧！"), nested=[
    cx(ET, R("考验你是否能拯救全宇宙的时刻来到了！你可是响当当的大英雄，还不快点华丽丽地把它组装起来！"),
       ch(R("这……好吧！我只能义不容辞地组装它了！"), action="buildupMachine"))])))
_line597 = cx(ET, R("哟呵呵！我就知道这点小事对你来说太容易啦，所以不如顺便帮我把电线也理一理吧！"), ch(R("电线啊……好吧。"), action="powerLine"))
talk["149_596_afterRe"] = xml(cx(ET, R("哟呵呵！我就知道这点小事对你来说太容易啦，所以不如顺便帮我把电线也理一理吧！"),
                                 ch(R("电线啊……好吧。"), action="powerLine", taskId=596)))
talk["149_597_leiming3"] = xml(_line597)
talk["149_597_afterLine"] = xml(cx(ET, R("嘿哟哟！真厉害！")),
    cx(ET, R("嘿哟哟！我的无敌的雷霆光罩要启动啦！"), ch(R("终于可以启动了啊。"), action="task590Finished", taskId=597)))

# ---------------------------------------------------------------- 598 从天而降的来客
quest(598, "从天而降的来客", [599, 600, 601, 602, 603, 604, 605, 606, 607], 12, [590], 8, "leiming3",
      {601: (101, "20304,1"), 606: (14, "1|83:3,133:1,42:3")})
step_panels(598, [599, 600, 601, 602, 603, 604, 605, 607])
scene_row("leiming3", 598, [599, 600, 601, 602, 603, 604])
scene_row("yabistudy", 598, [605, 606, 607])
talk["149_599_leiming3"] = xml(cx(ET, R("雷霆光罩启动！"), ch(R("哇塞！"), action="599_thunder")))
talk["1_599_thunder"] = xml(cx(HELLO, R("主人快看，它会吸收闪电！"), ch(R("哇塞”居然还有这么神奇的能力，这个雷霆光罩简直太威武了！"), nested=[
    cx(ET, R("只有我华丽丽的智慧才能做得到这么华丽丽的事情。"), ch(R("我怎么突然觉得这个语气怪怪的……有点耳熟……"), action="599_jump"))])))
talk["1_599_jump"] = xml(cx(ET, R("哟呵呵！果然把你吸引过来了！太好了！这回功劳可就是我一个人的了！")),
    cx(HELLO, R("难道是传说中的托尔索？电系中非常强大的亚比？？！！"), ch(R("这……这是怎么回事？"), action="599_change")))
talk["1_599_change"] = xml(cx(FEILI, R("啊哈哈，托尔索我就带走啦！我要让雷霆光罩吸收它的电能！成为无敌的武器！"),
                              ch(R("我……我简直……这家伙居然是达斯特的菲莉！"), action="599_finish", taskId=599)))
talk["66_600_leiming3"] = xml(cx(FEILI, R("傻兮兮的，是不是觉得我菲莉的易容术比以前更厉害了？只是你怎么没什么长进呀？"),
                                 ch(R("我是不会就这样让你离开的！"), action="600_appear")))
talk["1_600_appear"] = xml(cx(FEILI, R("哟呵呵，你可不是我菲莉的对手！")),
    cx(FEILI, R("没有长进的你怎么可能打败已经名扬宇宙的达斯特最美丽的外交大将菲莉？"), ch(R("我倒想看看你还有什么把戏！"), nested=[
        cx(FEILI, R("哟哟哟，看好了！全宇宙第一超人气激爆天团——雷“暴”乐“团”！华丽丽登场！"), ch(R("……什么乱七八糟的东西……"), nested=[
            cx(FEILI, R("哎呀呀！怎么才你一个人？我华丽丽的雷暴乐团呢？")),
            cx(KAPS, R("嗯，美丽的外交部长菲莉，乐团人气暴涨，其他成员通告排满，没空来了。")),
            cx(FEILI, R("哟呵呵，没关系，一个人就能轻松对付你这个傻兮兮的小虎子了！"), ch(R("手下败将！"), action="600_finish", taskId=600))]))])))
_kaps601 = cx(KAPS, R("我知道你其实很害怕，你现在逃跑还来得及的，我可帕斯绝不追究。"), ch(R("抢我台词……逃跑的应该是你吧！"), action="601_fight"))
talk["19_601_leiming3"] = xml(_kaps601)
talk["116_601_lose"] = xml(_kaps601)
talk["116_601_win"] = xml(cx(KAPS, R("愚不可及，赢了只是一时的侥幸，秒杀你是随时的事情。")),
    cx(FEILI, R("真可恶！就让你先得意得意吧，以为我菲莉那么好对付，你可就想错了！更厉害的还在后头呢！"),
       ch(R("如果我没估计错，你们是时间逃跑了啊。"), action="601_escape", taskId=601)))
talk["1_601_lastTalk"] = xml(cx(TORSO, R("#￥%…………"), ch(R("这……它在说什么呢？"), action="601_nextTalk")))
talk["150_602_leiming3"] = xml(cx(HELLO, R("笨主人！说过多少次了，HELLO能听懂所有亚比的语言，HELLO来帮你。")),
    cx(HELLO, R("咦？啊？诶？"), ch(R("HELLO你怎么了？"), action="602_finish", taskId=602)))
_torso603 = [cx(HELLO, R("主人小心，它……它打过来了！"), ch(R("不是吧！"), nested=[
    cx(HELLO, R("主人小心啊！托尔索可是很厉害的！"), ch(R("你主人我也是很厉害的！"), action="603_fight"))]))]
talk["150_603_leiming3"] = xml(*_torso603)
talk["1_603_lose"] = xml(*_torso603)
talk["1_603_win"] = xml(cx(HELLO, R("呼……托尔索看起来冷静一些了。"), ch(R("接下来就看HELLO你的了！"), action="603_finish")))
talk["150_604_leiming3"] = xml(cx(TORSO, R("……%&……￥#@%&*…………")),
    cx(HELLO, R("嗯！哦！原来如此！"), ch(R("到底怎么回事？"), nested=[
        cx(HELLO, R("托尔索其实是守护雷鸣大陆的亚比，但是这些年来电系亚比经常无故消失，让托尔索警惕心非常的高。")),
        cx(HELLO, R("刚才看到我们与达斯特人站在一起，以为我们也是坏人呢。"), ch(R("刚才的事非常抱歉……但是我们是好人，请相信我们！"), nested=[
            cx(HELLO, R("我们从是奥拉星来的，我们来寻找辉之碎片和三英雄！")),
            cx(HELLO, R("看，这是我们一路上获得的英雄勋章。")),
            cx(TORSO, R("……%&……￥#@%&*…………")),
            cx(HELLO, R("主人，托尔索肯相信我们了！"), ch(R("太好了！"), nested=[
                cx(HELLO, R(f"主人，托尔索受伤了，我们带它去{O}亚比研究中心贝鲁特{C}那里吧。"),
                   ch(R("好的！"), action="604_showTransport", taskId=604))]))]))])))
# 贝鲁特 greets with his lines of 2012 (the video: three of them, one each time), then the quest's button.
talk["11_605_yabistudy"] = xml(cx(BERUT, R("我的能力，是与生俱来的。"), ch(R("从天而降的来客"), nested=[
    cx(BERUT, R("我早就知道你会过来。"), ch(R("你难道还会预测未来？"), nested=[
        cx(BERUT, R("没有什么是我贝鲁特做不到的。"), ch(R("贝鲁特，快帮忙治疗托尔索吧，它受伤了！"), action="605_appear"))]))])))
talk["1_605_appear"] = xml(cx(BERUT, R("这不是托尔索吗？这么珍贵的亚比，居然让你们碰上了！")),
    cx(HELLO, R("原来你没有预测到托尔索的到来啊。")),
    cx(BERUT, R("我只是想告诉你们托尔索的珍贵罢了。")),
    cx(BERUT, R("发生了什么？怎么受了这么严重的伤呢？"), ch(R("啊……这个……难道没办法治好吗？"), nested=[
        cx(BERUT, R("像我这样的智者，怎么可能会让这种情况出现！"), ch(R("那应该怎么办？"), nested=[
            cx(BERUT, R(f"你们去收集一些药物材料给我吧，我需要{O}3个艾夕区的雪盐、1个海文花园的永恒泉水和3个思伍德区的阳光果{C}来进行治疗。"),
               ch(R("好，我这就去！"), taskId=605))]))])))
talk["11_606_yabistudy"] = xml(cx(BERUT, R("我相信自己是最聪明的！"), ch(R("从天而降的来客"), nested=[
    cx(BERUT, R(f"收集{O}3个艾夕区的雪盐、1个海文花园的永恒泉水和3个思伍德区的阳光果{C}来给我。"), ch(R("好吧！")))])))
talk["11_607_yabistudy"] = xml(cx(BERUT, R("我想……没有我解决不了的问题。"), ch(R("从天而降的来客"), nested=[
    cx(BERUT, R("已经收集好了所需的药材吗？"), ch(R("是的，药材已经收集完了。"), nested=[
        cx(BERUT, R("托尔索的恢复需要一点时间，请你耐心等待。"), ch(R("好的。"), action="607_curMovie"))]))])))

# ---------------------------------------------------------------- 615 摧毁雷霆光罩
quest(615, "摧毁雷霆光罩", [616, 617, 618, 619, 620, 621, 622, 623, 624], 12, [598], 8, "yabistudy",
      {620: (101, "10156,1")})
step_panels(615, [616, 617, 618, 619, 620, 621, 622, 623, 624])
scene_row("yabistudy", 615, [616])
scene_row("leiming1", 615, [617])
scene_row("leiming2", 615, [618])
scene_row("leiming3", 615, [619, 620, 621])
scene_row("leiming4", 615, [622, 623, 624])
# The video (4399's 摧毁雷霆光罩, 29 October 2012) shows no words after the films of 托尔索's, 古尔德's and 古力德's
# running away: those talks (nextTalk, lastTalk) carry on without words, as the 2013 client's wordless contexts do.
talk["11_616_yabistudy"] = xml(cx(BERUT, R("我想……没有我解决不了的问题。"), ch(R("摧毁雷霆光罩"), nested=[
    cx(BERUT, R("你来的正是时候，托尔索已经基本康复了。"), ch(R("太好了！可以带它回雷鸣大陆了！"), nested=[
        cx(BERUT, R("可是你来的也不是时候，托尔索已经自己回去了。")),
        cx(HELLO, R(f"不是吧！主人！那我们也赶紧去{O}雷鸣大陆{C}吧。"), ch(R("赶紧赶紧……"), action="616_showTransport", taskId=616))]))])))
talk["150_617_leiming1"] = xml(cx(TORSO, R("……%&￥%……"), ch(R("HELLO，快来听听托尔索又在说什么。"), nested=[
    cx(HELLO, R("耶，亚比高级翻译——HELLO又出场了！")),
    cx(HELLO, R("一定要保护雷鸣大陆的亚比们……")),
    cx(HELLO, R("托尔索，等等啊！"), ch(R("托尔索怎么了，我们赶紧跟过去瞧瞧。"), action="task617_RunAway"))])))
talk["1_617_nextTalk"] = xml(cx(HELLO, "", action="617_showArrow", taskId=617))
talk["150_618_leiming2"] = xml(cx(TORSO, R("%￥……%……")),
    cx(HELLO, R("主人！托尔索说雷霆光罩会吸收尽电系亚比的电能，亚比们会有生命的危险！")),
    cx(HELLO, R("所以我们一定要摧毁雷霆光罩，才能拯救雷鸣大陆的亚比！"), ch(R("嗯！我们一起来帮助托尔索！"), action="task618_Attack")))
talk["150_618_afterAttack"] = xml(cx(HELLO, R("主人快看，雷霆光罩把托尔索的电能攻击都吸收了！托尔索的电能快消耗完了！"),
                                     ch(R("不行！这样下去托尔索会有危险！"), action="task618_Appear")))
talk["150_618_afterAppear"] = xml(cx(HELLO, R("主人！托尔索受伤了！"), ch(R("可恶！雷霆光罩把吸收了托尔索的电能放射了出来！"), nested=[
    cx(GULIDE, R("你们真聪明啊，这么快就看出我这个雷霆光罩是个好宝贝啊！不枉费我花了那么多钱去建造它啊！")),
    cx(GUERDE, R("表哥实在是英明！！"), ch(R("你们两兄弟又会干出什么好事！"), nested=[
        cx(GULIDE, R("那可是天大的好事！让你抢先体验我这个超级无敌的坐骑——机械八爪鱼的威力！")),
        cx(GUERDE, R("这可是我表哥最得意的力作！"), ch(R("什么破铜烂铁！"), nested=[
            cx(GULIDE, R("哼！就让你见识见识！把那只托尔索给我抓走！"), ch(R("什么！！"), action="task618_RunAway"))]))]))])))
talk["1_618_lastTalk"] = xml(cx(HELLO, "", action="618_showArrow", taskId=618))
talk["149_619_leiming3"] = xml(cx(ET, R("这里经常有落雷，很可怕的，不宜久留，你们还是请尽快离开。")),
    cx(HELLO, R("主人，又是那个研究员ET！一定是达斯特的菲莉来阻止我们去救托尔索！")),
    cx(ET, R("为了你们的生命安全，请马上离开此地。"), ch(R("你以为我会上第二次当吗？"), taskId=619)))


def _et620():
    return cx(ET, R("我是为了你们的生命着想，快离开吧！"), ch(R("我这次才不会上当！"), action="task619_fightWithET"), ch(R("让我再考虑一下。")))


talk["149_620_leiming3"] = xml(_et620())
talk["149_620_fightFail"] = xml(_et620())
talk["149_620_fightSuccess"] = xml(cx(ET, R("为你好居然来打我！！"), ch(R("别说这么好听，你这个骗子！"), nested=[
    cx(ET, R("我好言相劝，为什么你们要大打出手！"), ch(R("我可不会再相信你的谎话！"), nested=[
        cx(ET, R("我什么时候骗了你们！我可是第一次见到你们！")),
        cx(ET, R("我可是千辛万苦刚从达斯特人那里逃出来的！莫名其妙就又被你们欺负！"), ch(R("不会吧？！难道这个是真的？！"), nested=[
            cx(ET, R("如假包换！")),
            cx(HELLO, R("主人！看起来他不像在骗我们，讲话也不像菲莉。"),
               ch(R("这……原来我们刚刚才这么鲁莽？！"), action="task620_nextStep", taskId=620))]))]))])))
talk["149_621_leiming3"] = xml(cx(ET, R("你们这么匆匆忙忙的，要去干嘛？"), ch(R("托尔索被达斯特人抓走了，我们要去救它！"), nested=[
    cx(ET, R("托尔索！托尔索竟然被他们抓走了！拜托你，请务必救回托尔索啊！"), ch(R("好的！我一定会救回它！"), action="621_showArrow", taskId=621))])))
talk["54_622_leiming4"] = xml(cx(GULIDE, R("多么神奇的机器啊！！哈哈哈哈！快快吸收托尔索的电能吧！")),
    cx(HELLO, R("主人！托尔索被他们关在雷霆光罩里面了！"), ch(R("快放了它！"), action="task622_nextStep", taskId=622)))


def _gulide623():
    return cx(GULIDE, R("你别做白日梦了，或许把你身上的钱财都给我，强大的古力德大人可以考虑放过你，哈哈哈哈哈！"),
              ch(R("你才在做白日梦！我是不会放过你的！"), action="fightWithGulide"), ch(R("让你再得意一下，等会来收拾你！")))


talk["54_623_leiming4"] = xml(cx(GULIDE, R("只要吸尽托尔索的电能，就能制造出无敌的雷霆光罩武器！我们称霸宇宙的梦想就指日可待了啊！"),
                                 ch(R("哼！我！绝对不会让你们得逞！"), nested=[_gulide623()])))
talk["54_623_fightFail"] = xml(_gulide623())
talk["54_624_leiming4"] = xml(cx(GULIDE, R("你竟然抢夺了我花了那么多钱买回来的磁力数码板！你给我记住，我不会轻易放过你！"),
                                 ch(R("你也给我记住！我也不会放过你！"), nested=[
    cx(GUERDE, R("哼！可恶！表哥我们别理他！只要我们不告诉他磁力数码板可以打开雷霆光罩的机关，他也不能怎么样啊！")),
    cx(GULIDE, R(f"哈哈哈！真聪明！而且还有另外两块在{O}可帕斯和菲莉{C}那里，就算拿到我的那一块，他还是不能打开雷霆光罩啊！哈哈哈哈哈！")),
    cx(HELLO, R("主人！原来还有两块在可帕斯和菲莉那里。"), ch(R("我们去夺回来！"), nested=[
        cx(GUERDE, R(f"糟糕！我们好像说漏嘴了！表哥我们快走吧！我们可千万不能告诉他{O}可帕斯在雷鸣海滨{C}啊！")),
        cx(GULIDE, R("……笨蛋！你怎么又说出来了！我们快走！"), ch(R("看样子逃跑时间又到了。"), action="task624_RunAway"))]))])))
# The quest is done as the film of their running away ends (the video: 任务完成 at once, no words).
talk["1_624_lastTalk"] = xml(cx(HELLO, "", taskId=624))

# ---------------------------------------------------------------- 625 争分夺秒的营救
quest(625, "争分夺秒的营救", [626, 627, 628, 629, 630, 631, 632, 633, 634, 635, 636], 12, [615], 8, "leiming1",
      {627: (101, "20304,1")})
step_panels(625, [626, 627, 628, 629, 630, 631, 632, 633, 634, 635, 636])
scene_row("leiming1", 625, [626, 627])
scene_row("leiming2", 625, [628, 631, 632, 633])
scene_row("leiming3", 625, [628, 629, 630, 636])
scene_row("leiming4", 625, [634, 635])
talk["19_626_leiming1"] = xml(cx(KAPS, R("看来你还真是个固执愚蠢的人啊，现在遇到我应该懂得逃跑了吧。"),
                                ch(R("应该逃跑的是你吧！"), action="626_finish", taskId=626)))


def _kaps627():
    return cx(KAPS, R("你会为你的无理要求付出代价的。"), ch(R("谁付出代价还不知道呢！"), action="627_fight"), ch(R("我准备一下就和你打！")))


talk["19_627_leiming1"] = xml(cx(KAPS, R("我可没打算跟你这样的小鬼纠缠下去，走开！"), ch(R("哼！想逃走！除非你留下磁力数码板！"), nested=[
    cx(KAPS, R("哼！一定是古力德古尔德那两兄弟，这么轻易就把这么重要的机密给泄露了！尽给我找麻烦！"),
       ch(R("把磁力数码板交出来吧！"), nested=[_kaps627()]))])))
talk["19_627_lose"] = xml(_kaps627())
talk["19_627_win"] = xml(cx(KAPS, R("要不是我事务繁多，我才不会输给你这个小鬼！"), ch(R("借口！"), action="627_leave")))
talk["1_627_leave"] = xml(cx(HELLO, R("可帕斯朝雷鸣山丘跑过去了！"), ch(R("我们追！说不定能找到菲莉！"), action="627_showArrow", taskId=627)))
# Both 研究员ET stand there (149 菲莉's disguise, 155 the real one); the video's lines name no one apart.
talk["1_628_begin"] = xml(cx(HELLO, R("天哪！主人！HELLO一定眼花了，HELLO居然看到了两个研究员ET。"), ch(R("这是怎么回事？"), nested=[
    cx(REAL_ET, R("我是真的！")),
    cx(ET, R("你仔细看看，我跟这个冒牌货可不一样！")),
    cx(REAL_ET, R("你仔细看看，我可是绝对的真品！"), ch(R("我会仔细看的。"), action="628_finish", taskId=628))])))


def _et629():
    return cx(ET, R("你仔细看看，我可是如假包换的研究员ET。"), ch(R("我会拿放大镜看清楚你们的。"), action="629_game"))


talk["149_629_leiming3"] = xml(_et629())
talk["1_629_gamelose"] = xml(_et629())
talk["66_630_leiming3"] = xml(cx(FEILI, R("真讨厌！我那么完美的易容术居然就这样被你看穿了！"), ch(R("再完美也难逃我的火眼金睛！"), nested=[
    cx(FEILI, R("太气人了，我不会就这样算了的！"), ch(R("那你就华丽丽地逃跑吧！"), action="630_leave"))])))
talk["1_630_leave"] = xml(cx(HELLO, R("HELLO觉得逃跑是雷暴乐团的专利。")),
    cx(REAL_ET, R("这伙人阴险狡诈，不知接下来还有什么坏主意。")),
    cx(HELLO, R(f"对！我们赶紧去{O}雷鸣平原{C}追上菲莉！"), ch(R("说的对！"), action="630_showArrow", taskId=630)))


def _feili631():
    return cx(FEILI, R("哼！死缠烂打的小鬼，看我华丽丽地打败你！"), ch(R("那就来试试看吧。"), action="631_fight"), ch(R("等我喘口气。")))


talk["66_631_leiming2"] = xml(_feili631())
talk["1_631_lose"] = xml(_feili631())
talk["66_632_leiming2"] = xml(cx(FEILI, R("哟~瞧你这灰溜溜的表情，是不是觉得很失望？")),
    cx(FEILI, R("貌美如花的我怎么会这么容易就让你们达到目的呢？哟呵呵！")),
    cx(HELLO, R("难道菲莉把磁力数码板藏起来了吗？"), ch(R("很有可能！"), nested=[
        cx(FEILI, R(f"就算我告诉你我把磁力数码板藏在{O}雷鸣平原{C}了，你也找不到。"), ch(R("别小看人！"), action="632_finish", taskId=632))])))
talk["1_633_find"] = xml(cx(FEILI, R("哼！居然被你们找到了！"), ch(R("我可不认为这种事能难倒我。"), action="633_leave")))
talk["1_633_leave"] = xml(cx(HELLO, R(f"主人，三块磁力数码板都拿到了，我们赶紧去{O}雷鸣悬崖{C}救托尔索吧。"),
                             ch(R("好！我们这就去救托尔索！"), action="633_showArrow", taskId=633)))
talk["1_635_movie"] = xml(cx(FEILI, R("闪亮亮的主唱，菲莉小姐！")),
    cx(KAPS, R("一流鼓手，可帕斯大将！")),
    cx(GULIDE, R("千里挑一的贝司手，古力德富豪！")),
    cx(GUERDE, R("当~当~当~当~铛铛登场啦！")),
    cx(HELLO, R("托尔索已经被我们救出来了，别想再伤害它！"), ch(R("我会誓死保护托尔索的！"), nested=[
        cx(FEILI, R("都是你们，慢腾腾的，才让这次行动又失败了！")),
        cx(FEILI, R("不过雷霆光罩我们就收下了！")),
        cx(KAPS, R("古力德泄露军事机密，回去必定严惩！")),
        cx(GULIDE, R("这次的功劳又没了，回去记得把飞船的油钱还我！")),
        cx(GUERDE, R("我们会再回来的！"), ch(R("别跑！"), action="635_leave"))])))
talk["1_635_leave"] = xml(cx(HELLO, R("哎呀！主人！托尔索跳下悬崖不见了！"), ch(R("天啊，它还受伤着呢，怎么办？"), nested=[
    cx(HELLO, R(f"主人！我们先去找{O}研究员ET{C}，或许他能帮助我们。"), ch(R("好的，我们去找研究员ET。"), action="635_showArrow", taskId=635))])))


def _et636(et):
    return xml(cx(et, R("什么事情这么慌张呀？")),
               cx(HELLO, R("托尔索他跳下悬崖不见啦！")),
               cx(et, R("天哪！让我探测看看。")),
               cx(et, R("……")),
               cx(et, R(f"小奥拉，你别紧张，我会继续追踪托尔索的踪迹，{O}如果有信息会第一时间通知你的{C}！"), ch(R("好的！谢谢你！"), taskId=636)))


talk["155_636_leiming3"] = _et636(REAL_ET)
talk["149_636_leiming3"] = _et636(ET)

# ---------------------------------------------------------------- 640 执着的托尔索
quest(640, "执着的托尔索", [641, 642, 643, 644, 645, 646, 647, 648, 649], 12, [625], 8, "leiming3",
      {642: (14, "0|186:1,187:1,188:1"), 648: (14, "1|165:20,166:8,167:1")})
step_panels(640, [641, 643, 644, 645, 646, 647, 649])
scene_row("leiming3", 640, [641, 642, 643, 645])
scene_row("leiming1", 640, [642])
scene_row("leiming2", 640, [642])
scene_row("leiming4", 640, [644, 646, 647, 648, 649])
# 4399's video 执着的托尔索 (29 October 2012) gives every conversation; the detector is clicked for its 零件 (as there),
# and 研究员ET asks for the mirror's materials as 647 ends (the video: one conversation).
talk["149_641_leiming3"] = xml(cx(ET, R("我知道，你们是来询问托尔索的事情吧？"), ch(R("是啊，有托尔索的消息了吗？"), nested=[
    cx(ET, R("哎！不知道为什么，电系亚比探测器始终没能探测到托尔索的踪迹。"), ch(R("难道……托尔索该不会……"), nested=[
        cx(ET, R("托尔索应该平安无事，虽然科学仪器没有告诉我答案，但是我的第六感能感觉到。"), ch(R("…………"), nested=[
            cx(HELLO, R("HELLO不信托尔索不见了，HELLO要帮忙一起观察探测器！"), ch(R("是啊，不如大家一起研究一下吧。"), nested=[
                cx(ET, R("嗯，说的不错！那我们再研究研究吧。"), ch(R("好的"), action="moviestart"))]))]))]))])))
talk["149_641_MovieEnd"] = xml(cx(ET, R("哎！还是老样子，毫无反应啊！")),
    cx(HELLO, R("HELLO发现了一个奇怪的地方！"), ch(R("奇怪的地方？哪里？"), nested=[
        cx(HELLO, R("主人你看！这个探测器的开关灯不亮呢！"), ch(R("什么？！该不会是……坏的吧？！"), nested=[
            cx(ET, R("我对不起大家！我对不起全世界！")),
            cx(HELLO, R("HELLO表示压力很大啊！")),
            cx(HELLO, R("不过HELLO也很高兴！也许这表示托尔索还好好的呢！"), ch(R("对！只要修好它就能找到托尔索了！"), nested=[
                cx(ET, R("嗯……这是探测器的设计图，也许对修复探测器有帮助。")),
                cx(HELLO, R("咦，主人，现在的探测器比设计图上的探测器好像少了几个零件。"), ch(R("确实！这几个零件会在哪里呢？"), nested=[
                    cx(ET, R(f"你们可以在{O}雷鸣海滨、雷鸣平原和雷鸣山丘{C}三个地方找找，也许能找得到。"),
                       ch(R("好！我这就去！"), action="642_showFindPanel", taskId=641))]))]))]))])))
talk["149_642_leiming3"] = xml(cx(HELLO, P("根据探测器的设计图纸看看探测器究竟丢失了什么零件。去雷鸣海滨、雷鸣平原、雷鸣山丘寻找吧。"),
                                 ch(OK, action="642_showFindPanel")))
talk["149_643_leiming3"] = xml(cx(HELLO, P("找到了丢失的零件，快去雷鸣山丘找研究员ET修复探测器吧。"), ch(OK, action="643_showMakeUpPanel")))
talk["1_643_nextTalk"] = xml(cx(ET, R("太好了，终于找齐丢失的零件了！")),
    cx(HELLO, R("好想马上见到托尔索哦！赶快启动探测器吧！"), ch(R("哇！好期待！好兴奋！"), action="643_showMovie")))
talk["149_643_MovieEnd2"] = xml(cx(ET, R("看！有反应了！托尔索就在雷鸣悬崖那里呢！")),
    cx(HELLO, R(f"主人！我们快过去{O}雷鸣悬崖{C}吧！"), ch(R("好！我们立刻出发！"), action="643_showArrow", taskId=643)))
talk["150_644_leiming4"] = xml(cx(HELLO, R("主人！我们找到托尔索啦！HELLO高兴得都快哭了！"), ch(R("……托尔索，你怎么躲在这里啊？"), nested=[
    cx(TORSO, R("#@￥#……")),
    cx(TORSO, R("￥……%……")),
    cx(HELLO, R("托尔索说，跳下悬崖后，它没能追上达斯特人，但是心里总有隐隐的不安，于是回到了雷鸣悬崖，果然当晚，达斯特人又回来了！")),
    cx(HELLO, R("古力德古尔德从飞船上下来，古尔德还抱着雷霆光罩，偷偷摸摸地走过去把雷霆光罩放在了雷鸣悬崖上，然后两兄弟又上了飞船飞走了。")),
    cx(HELLO, R("托尔索本来想趁着这个机会破坏雷霆光罩，谁知道雷霆光罩一天不见，厉害了很多，怎么也打不坏了。"),
       ch(R("托尔索，你是好样的！但是只靠力气，恐怕战胜不了这个机器！"), nested=[
        cx(HELLO, R("可恶的达斯特人，一定又对雷霆光罩做了什么手脚！"), ch(R("一定是这样！"), nested=[
            cx(HELLO, R("HELLO觉得也许我们可以找研究员ET帮忙！他那么厉害，一定会有办法对付这台机器的！"),
               ch(R("好，那我们就去找研究员ET！"), action="644_showArrow", taskId=644))]))]))])))
talk["149_645_leiming3"] = xml(cx(ET, R("是你们！找到托尔索了吗？"), ch(R("托尔索已经找到了，可是还有个问题。"), nested=[
    cx(ET, R("什么问题？")),
    cx(HELLO, R("可怜的托尔索，已经拿雷霆光罩没辙了！"), ch(R("托尔索要破坏雷霆光罩一定有它的理由！"), nested=[
        cx(ET, R("我也感觉到雷霆光罩是个非常危险的机器！一定要摧毁才行！"), ch(R("莫非你已经想到方法了？"), nested=[
            cx(ET, R("咳咳！没有调查就没有发言权，我要去现场研究研究。"), ch(R("好！我也去一起看！"), action="645_showArrow", taskId=645))]))]))])))
talk["149_646_leiming4"] = xml(cx(ET, R("根据我多年的经验判断，现在的雷霆光罩已经不是原来的雷霆光罩了！")),
    cx(ET, R("想要直接破坏它是不可能的！"), ch(R("那该怎么办？难道没有办法了吗？"), nested=[
        cx(ET, R("或许我们可以试着破坏它的控制台！"), ch(R("这个可以试试！"), nested=[
            cx(ET, R("但是这个很危险，你愿意冒险尝试吗？"), ch(R("只要能阻止达斯特的阴谋，我什么都不怕！"), taskId=646))]))])))


def _et648():
    return cx(ET, R(f"你去帮我采集{O}雷鸣大陆的20个电磁石，8个电离粒子，1个雷磁石{C}，这些是必要的材料，它们都可以在雷鸣大陆采集到哦！"),
              ch(R("好！我这就去！"), taskId=647))


talk["149_647_leiming4"] = xml(cx(ET, R("根据我的智慧判断，也许能够破坏雷霆光罩的，只有雷霆光罩本身了！")),
    cx(HELLO, R("自己破坏自己？HELLO不明白……"), ch(R("是啊，雷霆光罩并不会自己摧毁自己啊。"), nested=[
        cx(ET, R("对了！镜子！我们可以利用镜子的反射！"), ch(R("镜子？"), nested=[
            cx(ET, R("普通的镜子能够反射光，如果我们能够做出一个特殊的镜子……")),
            cx(ET, R("哈哈！如果能做出一个反射电能的镜子，利用雷霆光罩放射的电能，再反射给雷霆光罩，就能够摧毁它了！")),
            cx(HELLO, R("哇！听起来好棒！"), ch(R("可是这种镜子要怎么才能做出来呢？"), nested=[_et648()]))]))])))
# While the materials are gathered: his own words again (the step is done when they are all in the bag).
_m648 = _et648()
_m648[3][0][2].pop("taskId")
talk["149_648_leiming4"] = xml(_m648)
talk["149_649_leiming4"] = xml(cx(ET, R("已经采集好了所需的材料吗？"), ch(R("嗯，已经采集好了。"), nested=[
    cx(ET, R("很好！可以准备制作电光反射镜了！"), ch(R("电光反射镜？！那是什么？！"), nested=[
        cx(ET, R("是我刚刚想出来的这个道具的名字，怎么样，不错吧！"), ch(R("名字挺威风的。"), action="moviestart3"))]))])))
talk["149_649_MovieEnd3"] = xml(cx(ET, R("太好了！终于完成了！"), ch(R("接下来要做什么？"), nested=[
    cx(ET, R("接下来就是见证奇迹的时刻！")),
    cx(ET, R("让我们来试着破坏雷霆光罩吧！"), ch(R("好！我等很久了！"), taskId=649))])))

# ---------------------------------------------------------------- 650 终结雷霆光罩
quest(650, "终结雷霆光罩", [651, 652, 653, 654, 655, 656, 657, 658, 659, 660, 661, 662], 12, [640], 8, "leiming4")
step_panels(650, [651, 652, 653, 654, 655, 656, 657, 658, 659, 660, 661, 662])
scene_row("leiming4", 650, [651, 652, 653, 654, 655, 656, 657, 658, 659, 660])
scene_row("maintown1", 650, [661])
scene_row("maintown2", 650, [662])
# 4399's video 终结雷霆光罩 (29 October 2012) gives every conversation up to the 辉之碎片. Where its words come one after
# another across a step (659's end, 660's start) the video shows the room between them: so they are two talks here.
talk["149_651_leiming4"] = xml(cx(ET, R("终于做好了这面电光反射镜！")),
    cx(HELLO, R("可是要怎么才能让这面镜子去摧毁雷霆光罩呢？"), ch(R("我也不明白。"), nested=[
        cx(ET, R("当雷霆光罩发动攻击时，电光反射镜会感应到能量自动移到攻击方向。")),
        cx(ET, R("这样攻击就能被反弹回去！从而达到摧毁它的控制台的目的！")),
        cx(ET, R("嗯……不过怎么才能使雷霆光罩产生电能攻击呢？")),
        cx(TORSO, R("@#￥……%")),
        cx(TORSO, R("！@#￥@……%")),
        cx(HELLO, R("太好了！托尔索说它可以帮助我们！")),
        cx(ET, R("嗯，大家一定要努力，争取一次成功！"), ch(R("对！不能再让雷霆光罩继续存在！"), action="651_destroy"))])))
talk["1_651_destroy"] = xml(cx(HELLO, R("太好了！我们做到了！")),
    cx(ET, R("看来我的科学实验成功了！"), ch(R("呼~终于可以松一口气了！"), nested=[
        cx(HELLO, R("主人不好！雷霆光罩变得好奇怪！"), ch(R("什么？！"), action="651_appear", taskId=651))])))
talk["66_652_leiming4"] = xml(cx(FEILI, R("哼！说什么宇宙无敌机器！现在居然被打得惨兮兮！")),
    cx(KAPS, R("菲莉小姐，可别小瞧多克特博士的能力！")),
    cx(KAPS, R("多克特博士可是对雷霆光罩进行了完美的改造！"), ch(R("你们到底对雷霆光罩动了什么手脚！"), nested=[
        cx(KAPS, R("幼稚的人们，你们是无法理解这其中的奥秘的。")),
        cx(KAPS, R("自动电能吸收系统已经开启，你们只要坐以待毙就足够了！")),
        cx(KAPS, R("雷鸣大陆……不，宇宙臣服于我们的日子终于到了！"), ch(R("自动电能吸收系统？那是什么？"), nested=[
            cx(HELLO, R("不好！托尔索别这样！"), ch(R("托尔索！别乱来！你会受伤的！"), action="652_shut"))]))])))
talk["1_652_shut"] = xml(cx(ET, R("托尔索！")),
    cx(HELLO, R("主人！快救救托尔索！"), ch(R("可恶！雷暴乐团，快点把托尔索给我放了！"), taskId=652)))


def _octopus653():
    return cx(GULIDE, R("嘿嘿嘿~想让我们放托尔索，先打败我的得意之作——机械八爪鱼吧！"), ch(R("打就打！"), action="653_fight"))


talk["50_653_leiming4"] = xml(_octopus653())
talk["1_653_lose"] = xml(_octopus653())
talk["66_654_leiming4"] = xml(cx(FEILI, R("古力德，带着你破烂烂的八爪鱼远离我的视线！雷暴乐团的脸都被你丢光了！"), ch(R("快给我放了托尔索！"), nested=[
    cx(FEILI, R("哼！机械八爪鱼只是道小菜，厉害的还在后面呢！"), ch(R("有招你就出！我可不怕！"), nested=[
        cx(FEILI, R("我们的战术可是绝对华丽丽！绝对不会失败的！"), ch(R("那就让我见识一下吧！"), action="654_hurt"))]))])))
talk["1_654_hurt"] = xml(cx(HELLO, R("托尔索！托尔索！你振作一点！")),
    cx(FEILI, R("哼哼哼！雷霆光罩吸收电能的速度加倍，托尔索恐怕是不行了，啊哈哈~！怎么样，是不是很完美的计划！"),
       ch(R("居然敢伤害我们的朋友！我不会放过你的！"), action="654_nextTalk", taskId=654)))
# In the video the idea is the HELLO's (the 2013 script opens this talk under 研究员ET's name).
talk["149_655_leiming4"] = xml(cx(HELLO, R("主人，HELLO刚才突然想到了一件事情！"), ch(R("什么事？"), nested=[
    cx(HELLO, R("雷霆光罩一下红色，一下蓝色。HELLO觉得，如果能使雷霆光罩显示的颜色混乱，它的系统是不是就会坏掉呢？！"),
       ch(R("听起来是个好主意！不过要怎么样才能做到让它颜色混乱呢？"), nested=[
        cx(HELLO, R("也许需要使用有颜色的攻击！"), ch(R("啊~我知道了！那就来试试吧！"), action="655_showShootAlter"))]))])))
talk["1_655_success"] = xml(cx(HELLO, R("太好了！主人！我们成功了！"), ch(R("谢谢你HELLO！你真是太聪明了！"), nested=[
    cx(HELLO, R("(*^__^*) 嘻嘻……咦？怎么回事？HELLO好像又听到了什么声音！"), ch(R("我好像也听到了……莫非……"), nested=[
        cx(HELLO, R("啊啊！真是不敢相信！雷霆光罩它又复活了！"), ch(R("还真是台难缠的机器！"), nested=[
            cx(HELLO, R("不好！它要发出电能攻击了！"), ch(R("糟糕！快使用电光反射镜！"), action="655_evolution"))]))]))])))
talk["1_655_evolution"] = xml(cx(GULIDE, R("给多克特的研究经费总算是没白费！我的电击八爪鱼终于诞生了！"),
                                 ch(R("电击八爪鱼又怎么样！"), action="655_finish", taskId=655)))


def _octopus656():
    return cx(GULIDE, R("让你尝尝电击八爪鱼的厉害！"), ch(R("我才不怕！"), action="656_fight"), ch(R("让我再准备一下。")))


talk["54_656_leiming4"] = xml(cx(GULIDE, R("你们这些自不量力的小鬼，等着输了以后哭鼻子回家吧！"),
                                 ch(R("哼！我今天就代替托尔索教训你们！"), nested=[_octopus656()])))
talk["1_656_lose"] = xml(_octopus656())
talk["54_657_leiming4"] = xml(cx(GULIDE, R("不中用的东西！居然连个小孩子都打不过！"), ch(R("别小瞧人了！"), nested=[
    cx(GUERDE, R("表哥，等我们回去就叫多克特把研究经费全部要回来！")),
    cx(GULIDE, R("没错！")),
    cx(GULIDE, R("吵吵嚷嚷的！谁在那里乱叫啊！"), action="657_down")])))
talk["1_657_down"] = xml(cx(HELLO, R("糟糕！电击八爪鱼又站了起来！"), ch(R("可是它的样子有点奇怪！"), nested=[
    cx(GULIDE, R("不错！还算对主人有点忠心！")),
    cx(HELLO, R("HELLO觉得电击八爪鱼有点可怜……"), ch(R("可惜跟错了主人！"), taskId=657))])))
talk["54_658_leiming4"] = xml(cx(GULIDE, R("电击八爪鱼！快点把他们都消灭掉！"), ch(R("休想！"), action="658_fight")))
talk["54_659_leiming4"] = xml(cx(GULIDE, R("我的电击八爪鱼可是一等一的厉害！"),
                                 ch(R("怎么可能？！电击八爪鱼怎么会突然变得这么强？！"), action="659_help")))
talk["1_659_help"] = xml(cx(GULIDE, R("真没用！这么简单就被雷鸣托尔索打倒了！")),
    cx(FEILI, R("真讨厌！又要灰溜溜地逃走了！人家不喜欢这样！")),
    cx(KAPS, R("今天就先放过你们！不过我们不会善罢甘休的！")),
    cx(GULIDE, R("我们会再回来的！"), ch(R("你们还是赶紧逃跑吧！"), action="659_leave")))
talk["1_659_leave"] = xml(cx(ET, R("一场恶战终于结束了！邪恶的力量终于离开了雷鸣大陆。"), ch(R("邪恶的事物终究是要失败的！"), taskId=659)))
talk["149_660_leiming4"] = xml(cx(ET, R("谢谢你们为雷鸣大陆做出的一切贡献！"), ch(R("不用谢！不过我们都还没找到辉之碎片，怎么办呢？"), nested=[
    cx(ET, R("辉之碎片，我好像有听过，在很久很久以前……")),
    cx(HELLO, R("主人！HELLO突然感觉到，雷霆光罩中似乎有辉之碎片的气息！"), ch(R("真的假的？"), nested=[
        cx(HELLO, R("HELLO可是寻找辉之碎片的专家呀！")),
        cx(ET, R("这次让我们来帮助你们取出辉之碎片吧！"), ch(R("真的吗？太感谢了！"), action="660_appear"))]))])))
talk["1_660_appear"] = xml(cx(HELLO, R("太棒了！又找到一片辉之碎片了！"), ch(R("我们去传送核心融合辉之碎片吧！"), action="660_showTransport", taskId=660)))
talk["1_661_maintown1"] = xml(cx(HELLO, P("辉之碎片融合成功了，快向司令官麦哲伦报告吧！"), ch(OK, action="661_showTransport", taskId=661)))
talk["9_662_maintown2"] = xml(cx(CHIEF, CHIEF_GREETING, ch("终结雷霆光罩", action="662_CheckAddiction")))

# ================================================================ 艺术之都 (area 9): 729, 737, 759, 769, 775, 794
# Words: 4399's walkthrough videos (2012) 新区艺术之都的辉之碎片任务攻略, 意想不到的相遇 with 突然现身的黑影, and 最危险即最
# 安全 with 斗智斗勇保名画; the walkthroughs 15924 … 15932 (28 February 2012) for the rest. Scripts taskext/task729 … task794
# (game/). Places: yishuzhidu1 艺术广场, yishuzhidu2 艺术馆, yishuzhidu3 艺术长廊, yishuzhidu4 名画家小屋,
# yishuzhidu5 小屋密室; furnitureshop 家具店; feier1 费尔村落; maintown1 传送核心; maintown2 指挥中心.
DETECTIVE, ARTIST, MIGAO, BUTLER, KID, CUBE, FLORA, XIPU = 184, 185, 186, 187, 188, 189, 194, 67

# ---------------------------------------------------------------- 729 初入艺术之都
quest(729, "初入艺术之都", [746, 730, 731, 732, 745, 733, 734, 735, 736], 11, [150], 9, "yishuzhidu1",
      {745: (14, "0|201:1,202:1,203:1")})
step_panels(729, [730, 731, 732, 733, 734, 735, 736])
panels["745"] = {"cn": "mmo.taskpanel.task729.Taskpanel745", "fn": "taskpanel/tp729"}
scene_row("yishuzhidu1", 729, [746, 735, 736], [729])
scene_row("yishuzhidu2", 729, [746, 730, 731, 732, 733, 734, 736])
scene_row("furnitureshop", 729, [745])
# 4399's video 新区艺术之都的辉之碎片任务攻略 (2012) gives 初入艺术之都 and 名画的神秘失踪 from the 馆长's first words in
# the 艺术馆 to 管家巴斯's door. In the scripts of December 2012 the quest starts at the 馆长 in 艺术广场, whose words no video
# shows (his line of the 2012 walkthrough, then the quest's button). The 馆长 sends the player to three shops, as in 2012;
# the scripts of December 2012 put the three things in the 家具店.
start["185_729_yishuzhidu1"] = xml(cx(ARTIST, R("谁能帮帮我啊？"), ch("初入艺术之都", action="729_Begin", starterId=729)))
talk["185_730_yishuzhidu2"] = xml(cx(ARTIST, R("第六感！我的第六感告诉我，一定有什么在暗中窥视着我们。"), ch(R("请问你到底怎么了……"), nested=[
    cx(ARTIST, R("马上就要开展览会了，可是艺术馆还完全没布置好啊。")),
    cx(HELLO, R("原来是这样！HELLO还以为有什么不详的事情发生了呢。"), ch(R("大白天的别吓唬人啊。"), nested=[
        cx(ARTIST, R("能请你们为我这个伟大的艺术家做件事吗？"), ch(R("说吧，我最热心了。"), nested=[
            cx(ARTIST, R("那就请你们帮我布置一下会场吧。"), ch(R("行，小菜一碟。"), action="goto731", taskId=730))]))]))])))
talk["185_731_yishuzhidu2"] = xml(cx(ARTIST, R("请利用给出的东西去布置艺术馆吧。"), ch(R("好的。"), action="showpanel")))
talk["185_731_panelok"] = xml(cx(ARTIST, R("现在的年轻人还真不错。"), ch(R("那还用说。"), action="goto732", taskId=731)))


def _things745():
    return cx(ARTIST, R(f"听说{O}流星大陆的潮流前线、家具店和道具店{C}那里的东西都很不错，请为我找来横幅、摄像机和电子屏风吧。"),
              ch(R("我这就去。"), taskId=732))


talk["185_732_yishuzhidu2"] = xml(cx(ARTIST, R("那不如你再帮我一个忙吧。"), ch(R("没问题，今天我高兴。"), nested=[_things745()])))
_t745 = _things745()
_t745[3][0][2].pop("taskId")
talk["185_745_yishuzhidu2"] = xml(_t745)
talk["185_733_yishuzhidu2"] = xml(cx(ARTIST, R("没想到你还挺能干的，这么快就找来了这些好东西。"), ch(R("哈哈，哪里哪里。"), action="movie733")))


def _letter734():
    return cx(ARTIST, R(f"我一直都在艺术馆内，邀请函肯定就掉落{O}在艺术馆内的某个地方{C}。"), ch(R("好，一定要找出来。"), taskId=733))


talk["185_733_zhaoji"] = xml(cx(ARTIST, R("嗯~嗯~嗯~我的直觉告诉我，有什么糟糕的东西正在暗中进行着。"), ch(R("又怎么了？"), nested=[
    cx(ARTIST, R("我找不到本来随身带着的邀请函了！")),
    cx(HELLO, R("这下真是不妙。还是赶紧找找吧。"), ch(R("可是去哪里找呢？"), nested=[_letter734()]))])))
_t734 = _letter734()
_t734[3][0][2].pop("taskId")
talk["185_734_yishuzhidu2"] = xml(_t734)
talk["1_734_gogo"] = xml(cx(HELLO, R("主人，邀请函被那只亚比给叼走啦，我们去艺术广场追上它！！"), ch(R("我们追！"), taskId=734)))


def _cube735():
    return cx(CUBE, R("就不给你就不给你！"), ch(R("那我可对你不客气啦！"), action="fightfight"), ch(R("让我准备一下。")))


talk["189_735_yishuzhidu1"] = xml(cx(HELLO, R("快把邀请函还给我们！")), _cube735())
talk["189_735_failed"] = xml(_cube735())
talk["189_735_win"] = xml(cx(CUBE, R("抢我东西的人最讨厌啦！")),
    cx(HELLO, R("明明抢东西的人是你！"), ch(R("这次就放过你吧。"), action="movieescape")))
# The video shows no words after the 数码魔方 runs off with the invitation dropped.
talk["1_735_movieescape"] = xml(cx(HELLO, "", taskId=735))
talk["185_736_yishuzhidu2"] = xml(cx(ARTIST, R("太好了，找回了邀请函。"), ch(R("好啦，我还有事，先走啦。"), nested=[
    cx(HELLO, R("今天怎么这么多事情要帮忙啊。"), ch(R("只能好人做到底啦。"), nested=[
        cx(ARTIST, R("因为马上就要举行展览会啦，可是我都还没有送完邀请函。能不能拜托你帮忙把剩下的邀请函送出去呢？"),
           ch(R("好吧，都要送给哪些人呢？"), nested=[
            cx(ARTIST, R(f"需要送给{O}艺术广场的星际警探、艺术长廊的疯画家米高、名画家小屋的基德{C}。")),
            cx(ARTIST, R(f"请务必{O}先去送给基德{C}，他可是名画家的后代，{O}基德在名画家小屋哦{C}。"),
               ch(R("好的！交给我吧！"), action="736_show_talk", taskId=736))]))]))])))

# ---------------------------------------------------------------- 737 名画的神秘失踪
quest(737, "名画的神秘失踪", [738, 739, 740, 741, 742, 743, 744], 12, [729], 9, "yishuzhidu3")
step_panels(737, [738, 739, 740, 741, 742, 743, 744])
scene_row("yishuzhidu3", 737, [738, 739, 743, 744])
scene_row("yishuzhidu1", 737, [740, 741, 743])
scene_row("yishuzhidu2", 737, [741, 742, 743])
talk["187_738_afteropendoor"] = xml(cx(BUTLER, R("您好，请问有何贵干？")),
    cx(HELLO, R("啊，我们是来代替馆长阿提斯特送邀请函的。"), ch(R("几天后的展览会，希望基德先生能够出席。"), nested=[
        cx(BUTLER, R("我家少爷现在不在家，就由我转交给他吧。"), ch(R("嗯……这样也好。"), nested=[
            cx(BUTLER, R("那就这样吧，再见。"), ch(R("……再见。"), action="187_closedoor"))]))])))
talk["1_738_afterclosedoor"] = xml(cx(HELLO, R("感觉好冷漠哦。"), ch(R("是啊……"), nested=[
    cx(HELLO, R("本来还想趁机进入感受一下名画家家里的艺术气息呢。"), ch(R("算啦，我们还有两封邀请函要送呢。"), nested=[
        cx(HELLO, R("嗯，接下来是艺术长廊的疯画家米高。"), ch(R("出发咯！"), taskId=738))]))])))
talk["1_739_seemichael"] = xml(cx(HELLO, R("主人，有个人挂在树上了呢。")),
    cx(MIGAO, R("这么明显的事情你们就不用说出来啦。")),
    cx(MIGAO, R("你们真是让我火大，我可是人称疯画家的米高，小心我的米粉揍你哦！")),
    cx(HELLO, R("呀~居然是我们要找的人，那还是赶紧让他下来吧。"), ch(R("好吧，那就帮他一次吧。"), action="186_readyhelpmichael")))
talk["1_739_afterhelpmichael"] = xml(cx(HELLO, R("居然从那么高的树上跳下来，太乱来了。"), ch(R("什么事情这么高兴啊？"), nested=[
    cx(MIGAO, R("我刚在树上认认真真、仔仔细细地观察了小鸟破壳而出的全过程，真是太过瘾了。")),
    cx(MIGAO, R("结果准备下来的时候却发现动不了了，哈哈哈哈！"), ch(R("看来你的心情确实特别好。"), nested=[
        cx(MIGAO, R("哇哦~那是什么？"), ch(R("是馆长阿提斯特让我们转交给你的，希望你能出席几天后的展览会。"), nested=[
            cx(MIGAO, R("哇，展览会，我一定会去的。"), ch(R("期待你的到来。"), taskId=739))]))]))])))
talk["184_740_yishuzhidu1"] = xml(cx(DETECTIVE, R("遵纪守法是每个公民应尽的责任。你们是要报案，还是要寻求保护？")),
    cx(HELLO, R("警探你好，我们是帮馆长阿提斯特来送邀请函给你的。")),
    cx(HELLO, R("几天后将在艺术馆举行展览会，会展出很多名画呢。"), ch(R("希望能邀请到你出席。"), nested=[
        cx(DETECTIVE, R("既然你们诚心诚意地邀请了，那我会认认真真考虑的。"), ch(R("太好了！"), taskId=740))])))
talk["185_741_yishuzhidu2"] = xml(cx(ARTIST, R("我的预感、我的预感得到了证明。")),
    cx(ARTIST, R("有一股邪恶的力量靠近了艺术之都！它的魔爪伸向了伟大的艺术！")),
    cx(HELLO, R("馆长！馆长！你怎么了？！中邪了吗？！"), ch(R("看起来似乎发生了不好的事情。"), nested=[
        cx(ARTIST, R("魔爪觊觎着艺术的财富！我身为馆长，到底要怎么办才好？"), ch(R("馆长你冷静一点，到底出了什么事？"), nested=[
            cx(ARTIST, R("就在刚才，馆内最有名的画被盗了！")),
            cx(HELLO, R("这可太糟糕了！立刻报警啊，快点报警！"), ch(R("对，有困难找警察啊。"), nested=[
                cx(ARTIST, R("我已经报警了。可是暗中活动的那些东西，不会就此打住的。"),
                   ch(R("暗中活动的东西到底是什么呢？"), action="policetrunup"))]))]))])))
talk["184_741_Police"] = xml(cx(ARTIST, R("调查吧，随便调查吧！")),
    cx(DETECTIVE, R("我需要在馆内进行线索的查找，希望你们能够配合。"), ch(R("我们也要来帮忙！"), taskId=741)))
talk["184_742_yishuzhidu2"] = xml(cx(HELLO, P("名画失窃，让我们看看摄像机有没有拍下什么线索。"), ch(OK)))
talk["1_742_afterclickvidicon"] = xml(cx(HELLO, R("主人，摄像机内也许记录了些什么线索。"), ch(R("对，我们看看摄像机的录影吧。"), action="1_beginwatchvideo")))
talk["1_742_aftervideo"] = xml(cx(HELLO, R("这不是疯画家米高吗？难道……难道名画丢失跟他有关？"),
                               ch(R("目前还不能完全肯定，再在艺术馆内找找别的线索吧。"), action="1_findotherkey")))
talk["1_742_afterfindkey"] = xml(cx(HELLO, R("这是……艺术长廊的那棵树的树须，这下疯画家米高的嫌疑更大了啊。"),
                                 ch(R("是啊，但是我们必须找到关键的证据。"), action="1_findmorekey")))
talk["1_742_afterfindmorekey"] = xml(cx(HELLO, R("主人，这里有脚印！"), ch(R("这是条重要线索！如果能找到脚印的主人就好了！"), nested=[
    cx(DETECTIVE, R("这边可是能够去往艺术长廊方向的呢，说不定犯人已经往艺术长廊那边逃走了。")),
    cx(HELLO, R("那我们不如赶紧去艺术长廊那边调查一下吧。")),
    cx(DETECTIVE, R("犯人从这么高的窗台跳下去，一定是走得很匆忙，说不定还没藏好画，我们要抓紧时间。")),
    cx(HELLO, R("HELLO觉得，有勇气从这么高的地方跳下去的也只有米高了……之前他不是还从树上跳了下来么？"),
       ch(R("哎……希望不是他吧。"), taskId=742))])))
_alibi = xml(cx(MIGAO, R("呜哇~哇哦~"), ch(R("不好意思打扰一下。"), nested=[
    cx(MIGAO, R("哟嚯~啦啦~")),
    cx(MIGAO, R("什么事情啊，别打扰我作画。")),
    cx(DETECTIVE, R("艺术馆内有一副名画失踪了，就在这个小时之内。")),
    cx(MIGAO, R("什么？居然有这种事情，我能帮什么忙吗？")),
    cx(DETECTIVE, R("艺术馆里找到证据证明偷走名画的小偷往这个方向跑了，请问你有没有看到可疑的犯人。")),
    cx(MIGAO, R("我一直都在作画，没有看到什么可疑人物。")),
    cx(HELLO, R("怎么可能，明明摄像机都拍到他了。"), ch(R("这明显是在说谎啊。"), nested=[
        cx(DETECTIVE, R("那请问你有没有不在场证明，能说明你没有去过艺术馆呢？")),
        cx(MIGAO, R("基德的管家巴斯之前一直都在旁边欣赏我的画，几分钟前才离开，他可以证明。")),
        cx(HELLO, R("这怎么可能！米高肯定离开过这里的。"), ch(R("看来还要去调查一下那位管家巴斯。"), taskId=743))]))])))
talk["184_743_yishuzhidu3"] = _alibi
talk["186_743_yishuzhidu3"] = _alibi
talk["184_744_yishuzhidu3"] = xml(cx(HELLO, P("米高居然有不在场证明，看来还要去找管家调查一下。"), ch(OK)))
talk["187_744_yishuzhidu31"] = xml(cx(BUTLER, R("您好，再次见面，请问又有何贵干？")),
    cx(HELLO, R("我们是来问点事情的。"), ch(R("对，事情有些敏感，还请不要介意。"), nested=[
        cx(DETECTIVE, R("请问刚才的一个小时，你都做了些什么，去了什么地方？")),
        cx(BUTLER, R("因为少爷不在家，所以下午闲得无聊，去艺术长廊欣赏了米高先生的画。")),
        cx(HELLO, R("两个人说的一样呢，那应该不会是假的啦。"), ch(R("那摄像机的录像怎么解释呢？"), nested=[
            cx(DETECTIVE, R("可否让我们进屋调查一下。")),
            cx(BUTLER, R("作为仆人的我是没有资格让陌生人进屋的。")),
            cx(BUTLER, R("少爷去外面游玩几天，很快就会回来了。")),
            cx(DETECTIVE, R("好，到时候请务必通知我们。"), ch(R("希望到时候能够进屋调查。"), taskId=744))]))])))

# ---------------------------------------------------------------- 759 意想不到的相遇
quest(759, "意想不到的相遇", [760, 761, 762, 786, 763, 764, 765, 766, 767, 768], 12, [737], 9, "yishuzhidu3",
      {763: (14, "0|208:1")})
step_panels(759, [760, 761, 762, 786, 764, 765, 766, 767, 768])
panels["763"] = {"cn": "mmo.taskpanel.task759.Taskpanel763", "fn": "taskpanel/tp759"}
scene_row("yishuzhidu3", 759, [760, 761, 762, 786])
scene_row("yishuzhidu4", 759, [786, 763, 764, 765])
scene_row("yishuzhidu5", 759, [765, 766, 767, 768])
# 4399's video 意想不到的相遇 and 突然现身的黑影 (2012) gives both quests from 科克's attack on the 小屋 to 弗洛拉's leaving;
# 巴斯's first talk (before the attack, which the video skips) is his own line of the 2013 data, then the quest's button.
talk["187_760_yishuzhidu3"] = xml(cx(BUTLER, D("少爷什么时候才能长大啊。"), ch("意想不到的相遇", action="760_AttackedHouseMovie")))
talk["187_760_afterfirstshoot"] = xml(cx(BUTLER, R("这野蛮的东西，居然对这么名贵而古老的房子动粗，实在让人火大！")),
    cx(HELLO, R("主人你看，这不是前段时间我们刚见过的科克吗？"), ch(R("对，就是多克特的亚比。"), nested=[
        cx(BUTLER, R("你们不要再叙旧了，赶紧来帮忙吧。"), ch(R("愿意效劳！"), action="760_kekeshoothouse"))])))
talk["1_760_aftershoothouse"] = xml(cx(HELLO, R("唉，主人，科克手中那门炮太厉害了，根本没法接近它啊。"),
                                       ch(R("是啊，只要能把它手中的炮给夺走就好办多了！"), nested=[
    cx(BUTLER, R("老爷留下来的屋子不能就这样被毁了！"), ch(R("看来只能拼了啊！"), nested=[
        cx(HELLO, R("主人，不好，房顶有人！"), ch(R("不好！难道是多克特来了？！"), action="760_someonecomes"))]))])))
talk["1_760_aftercomes"] = xml(cx(HELLO, R("主人！主人！我看到了不可思议的人啊！"), ch(R("难以置信！实在是太不可思议了！"), taskId=760)))
talk["194_761_yishuzhidu3"] = xml(cx(FLORA, R("您就是名画家小屋的管家巴斯吧！")),
    cx(BUTLER, R("没错！非常感谢您出手帮助了我们！")),
    cx(FLORA, R("没想到邪恶势力已经这么快到达了这里，是我晚来一步。")),
    cx(BUTLER, R("老爷精心保留下来的小屋差点就让他们毁了！"), ch(R("那个……我说……"), nested=[
        cx(FLORA, R("不过那可是达斯特人的亚比。达斯特人为什么要特意对一所房子进行攻击，你有没有想过？")),
        cx(BUTLER, R("也许是想要房间里世代流传的名画吧。"), ch(R("我说……你们……"), nested=[
            cx(FLORA, R("看来你虽然身为管家，却对周围的事情一无所知。")),
            cx(BUTLER, R("这么说来，少爷最近行为奇怪，也许确实有什么瞒着我。"), ch(R("你们到底要无视我多久啊……"), nested=[
                cx(FLORA, R("是谁一直在后面小声说话？"), ch(R("是……是我。"), nested=[
                    cx(FLORA, R("你？咦？哦！这不是#username#吗？"), ch(R("哇，好感动！你居然认识我？"), nested=[
                        cx(FLORA, R("当然了！我在异空间进行调查的时候，已经听闻你的小英雄事迹了。"), ch(R("哇塞，我也已经是英雄级别的人物了吗？"), nested=[
                            cx(FLORA, R("没错，你已经是奥拉星的英雄了！要继续加油哦！"), ch(R("没问题！绝对没问题！"), taskId=761))]))]))]))]))]))])))
talk["194_762_yishuzhidu3"] = xml(cx(BUTLER, R("原来你们都是奥拉星的英雄！那我想有些事也就不必再隐瞒了。")),
    cx(BUTLER, R("其实少爷这次外出的时间已经很长了，我觉得非常地不安。")),
    cx(BUTLER, R("少爷未归，偏偏房子又被袭击，我想事情也许并不简单。")),
    cx(FLORA, R("也许我们的要求有点过分，不过我们想进屋查看一下情况。")),
    cx(FLORA, R("屋内也许有什么重要线索，也许这些线索可以解释这一系列奇怪的情况。")),
    cx(FLORA, R("当然，如果实在不行，我们也不强求您。")),
    cx(BUTLER, R("…………")),
    cx(BUTLER, R("好吧，你们随我来。")),
    cx(HELLO, R("哇，弗洛拉好厉害，之前管家都不让我们进去呢。"), ch(R("要不怎么是弗洛拉呢！"), taskId=762)))
talk["187_786_yishuzhidu4"] = xml(cx(BUTLER, R("欢迎来到名画家小屋，希望你们能在这里找到你们想要的东西。")),
    cx(FLORA, R(f"到{O}工具箱{C}处找找看吧，画家也许会留下什么线索。"), ch(R("我这就去。"), taskId=786)))
talk["187_763_yishuzhidu4"] = xml(cx(HELLO, P("和管家巴斯一起进入名画家小屋，寻找线索吧。"), ch(OK)))
talk["194_764_yishuzhidu4"] = xml(cx(FLORA, R("找到了什么吗？"), ch(R("刚在小屋内找到螺丝起。"), nested=[
    cx(FLORA, R("这能说明什么呢？")),
    cx(BUTLER, R("让我看看……")),
    cx(BUTLER, R("我好像有点明白了……"), ch(R("你想到什么了吗？"), action="764_follownpc"))])))
talk["187_764_yishuzhidu4"] = xml(cx(BUTLER, R("没想到真的还有个门，门里面到底是什么呢？"), ch(R("快点打开门不就知道了吗？"), taskId=764)))
talk["187_765_yishuzhidu4"] = xml(cx(FLORA, R("难道不能打开这扇门吗？")),
    cx(BUTLER, R("我刚试过了，不行。也许要先破解六芒星之锁。"), ch(R("六芒星之锁？"), nested=[
        cx(BUTLER, R("是的。只有六芒星之锁能被开启，才能打开房门。"), ch(R("只好试一试了。"), action="765_OpenDoor"))])))
talk["194_765_afteropendoor"] = xml(cx(FLORA, R("真是神奇！让我们进去看看里面有什么吧。"), ch(R("我已经迫不及待了。"), action="765_GoIntoDoor", taskId=765)))


def _frame767(**kw):
    return cx(FLORA, R("不如先把墙上的画拿下来，看看是不是有什么被藏在了画框里吧。"), ch(R("好，我这就来。"), **kw))


talk["194_766_yishuzhidu5"] = xml(cx(FLORA, R("真不愧是艺术世家，里面这么多精致的画！")),
    cx(BUTLER, R("少爷已经是第五代传人了。"), ch(R("哇，已经有这么悠久的历史啦。"), nested=[
        cx(FLORA, R("虽然这个密室看起来一切都正常，但是总觉得有些不自然的地方。"), ch(R("确实，我也有这样的感觉呢。"), nested=[
            cx(FLORA, R("原来如此……我明白了。")),
            cx(FLORA, R("请问管家，为什么只有这些画要单独拿出来，放在这么隐秘的密室呢？"), ch(R("确实挺奇怪的。"), nested=[
                cx(BUTLER, R("的确有着无法解释的地方，其实我以前并不知道有这个密室，这次也让身为管家的我非常震惊。"),
                   ch(R("连管家都不知道，看来事情非同小可。"), nested=[_frame767(taskId=766)]))]))]))])))
talk["194_767_yishuzhidu5"] = xml(_frame767(action="play_movie_767_getpaint"))
talk["1_767_afteropenframe"] = xml(cx(HELLO, R("画还是那张画，并没什么特殊的东西呀。"), ch(R("难道是我们猜错了？"), nested=[
    cx(HELLO, R("哎哟，不小心撞到了一个东西。"), ch(R("HELLO你没事吧。"), action="767_magiclight"))])))
talk["1_767_aftershowpicture"] = xml(cx(HELLO, R("哎呀，真是不敢相信自己的眼睛。")),
    cx(FLORA, R("原来这才是这些画的真相。"), ch(R("好可怕，这么多武器设计图。"), taskId=767)))
talk["194_768_yishuzhidu5"] = xml(
    cx(FLORA, R("其实当年奥拉大战后我一直没能回到奥拉星，是因为发现达斯特军团一直在研究高智能大型杀伤性武器，所以决定暗中调查。")),
    cx(FLORA, R("达斯特一直都想称霸宇宙，他们为了达到目的绝对会不择手段。")),
    cx(FLORA, R("现在根据在密室的这些图纸看来，之前多克特的亚比过来攻击这间小屋绝对不是偶然，他们的目的一定是这间房子的图纸！")),
    cx(FLORA, R("这样想来，没准基德现在已经危险了！"), ch(R("是啊，如果抓住了基德，很多事情都很方便了。"), nested=[
        cx(BUTLER, R("少爷多日未归，难道真的被抓去了……")),
        cx(FLORA, R("事到如今，必须赶紧找到基德！"), ch(R("说得没错！"), taskId=768))])))

# ---------------------------------------------------------------- 769 突然现身的黑影
quest(769, "突然现身的黑影", [770, 771, 772, 773, 774], 12, [759], 9, "yishuzhidu5")
step_panels(769, [770, 771, 772, 773, 774])
scene_row("yishuzhidu5", 769, [770])
scene_row("yishuzhidu4", 769, [771, 772, 773, 774])
talk["194_770_yishuzhidu5"] = xml(cx(FLORA, R("虽然说当务之急是找到基德，但是现在没有任何线索，不好贸然行动。"), ch(R("那该怎么办？"), nested=[
    cx(FLORA, R("这里有这么多的武器设计图在，相信达斯特人一定会再来的。")),
    cx(FLORA, R("当达斯特人再来之时，就是我们采取行动的时候了。"), ch(R("这是个好办法。"), action="movie770"))])))
talk["187_770_yishuzhidu5_aftermovie770"] = xml(cx(HELLO, R("主人，HELLO刚才好像看到有什么东西从窗口飘了过去。"), ch(R("我怎么没看到？"), nested=[
    cx(HELLO, R("真的，就刚才，一闪而过了。"), ch(R("难道达斯特人已经来了吗？"), nested=[
        cx(BUTLER, R("是少爷回来了！太好了！")),
        cx(HELLO, R("基德没被达斯特人抓真是太好了！"), ch(R("是啊。"), nested=[
            cx(FLORA, R("我们也到小屋里面去会会基德吧。"), ch(R("好的！"), action="770_GoBackHouseMovie", taskId=770))]))]))])))
talk["188_771_yishuzhidu4"] = xml(cx(KID, R("亲爱的管家，我终于回来了，可把我累死了。")),
    cx(BUTLER, R("少爷，您这次出去这么长时间，是在令人担心。")),
    cx(BUTLER, R("即使是这样，出门的时候也该给身为管家的我打声招呼。")),
    cx(KID, R("好吧，下次我一定会注意的。"), ch(R("感觉两人关系挺不错的。"), nested=[
        cx(KID, R("怎么家里突然来了这么多客人。")),
        cx(BUTLER, R("之前有亚比莫名地袭击小屋，是他们击退了亚比，所以我擅自做主让他们进屋了。")),
        cx(BUTLER, R("还请主人原谅。")),
        cx(KID, R("这种事情你可以做主的。")),
        cx(FLORA, R("你好，基德。我们正想找你谈谈。")),
        cx(KID, R("谈什么？我现在正准备出门呢！"), ch(R("出门？不是才回来吗？"), nested=[
            cx(KID, R("我准备带着我的画，去各处游历。")),
            cx(FLORA, R("不行，这里的画你不能带走！"), action="goto772", taskId=771)]))])))


def _butler772():
    return cx(BUTLER, R("我劝你最好别插手少爷的事情。"), ch(R("这次我非插手不可。"), action="fightwithchamberlain"), ch(R("我先准备一下。")))


talk["187_772_yishuzhidu4"] = xml(cx(BUTLER, R("拿不拿画是我家少爷的自由，不需要外人多嘴！")),
    cx(FLORA, R("看来有时候武力是解决事情的必要方法。"), ch(R("这种角色，让我来吧。"), nested=[
        cx(FLORA, R("好，交给你了，#username#。"), ch(R("小菜一碟！"), nested=[_butler772()]))])))
talk["188_773_yishuzhidu4"] = xml(cx(KID, R("你们凭什么插手我的事，画是我的，我爱带去哪就带去哪。")),
    cx(FLORA, R("这可不行，你并没有对画的所有权。")),
    cx(KID, R("我没有？难道你有？")),
    cx(FLORA, R("我自然是没有。可是，你菲莉，更加没有。"), ch(R("什么？这家伙竟然是菲莉。"), action="movie773_1")))
talk["66_773_yishuzhidu4_aftermovie773_1"] = xml(cx(FEILI, R("哼！好久不见，弗洛拉！")),
    cx(FLORA, R("这么久没见，没想到你的易容术依然没有什么进步。")),
    cx(FEILI, R("居然敢这么嘲笑我！看我怎么华丽丽地打败你！利飞，上！")),
    cx(FLORA, R("不错，亚比倒是又有了一只新的嘛。可兰，去打败它吧！")),
    cx(FEILI, R("哼！没有常识的家伙，居然用木系来和火系战斗，是不是迫不及待地想要输给我啊！")),
    cx(FLORA, R("常识？！在压倒性的力量面前，常识不起任何作用！"), ch(R("没错！"), action="movie773_2")))
talk["66_773_yishuzhidu4_aftermovie773_2"] = xml(cx(FEILI, R("可恶！居然比上一次见面强了这么多！")),
    cx(FLORA, R("不是所有人都像你一样毫无进步！")),
    cx(FEILI, R("你、你、你……"), ch(R("无话可说了吧？"), action="movie773_3")))
talk["1_773_yishuzhidu4_aftermovie773_3"] = xml(cx(HELLO, R("刚才的神秘黑影好像从来没见过，速度太快了，HELLO都没看清他的模样。"),
                                                   ch(R("居然同时还把菲莉带走了，太厉害了。"), nested=[
    cx(FLORA, R("那个黑影……究竟会是谁呢？"), ch(R("可能是达斯特里面的谁吧。"), action="goto774", taskId=773))])))
talk["194_774_yishuzhidu4"] = xml(cx(FLORA, R("可是我之前并没有在达斯特的大将里面发现身手这么好的人。")),
    cx(HELLO, R("HELLO也觉得之前没有碰到这么厉害的人，可帕斯他们速度可没这么快。"), ch(R("说的也是呢！"), nested=[
        cx(FLORA, R("看来事情比我想象中的还要复杂，绝对不能掉以轻心啊。")),
        cx(BUTLER, R("我为我之前的鲁莽道歉。")),
        cx(FLORA, R("你身为管家，自然有管家的职责，那并不是你的错。")),
        cx(BUTLER, R("请放心，今后我一定会小心行事的。")),
        cx(FLORA, R("#username#，现在我必须离开这去调查一些事情，希望在这期间你能帮助我保护好这间小屋。"), ch(R("没问题！包在我身上吧！"), nested=[
            cx(FLORA, R("达斯特人可能会随时出现，一定要保持高度警惕。")),
            cx(FLORA, R("我会回来把一些情报交给管家巴斯，所以要记得跟他多沟通。"),
               ch(R("我会的！你放心吧！"), action="774_FuLuoLaLeaveMovie", taskId=774))]))])))

# ---------------------------------------------------------------- 775 最危险即最安全
quest(775, "最危险即最安全", [776, 793, 777, 778, 779, 780, 782, 781, 783, 804, 784, 785, 803], 12, [769], 9, "yishuzhidu4",
      {779: (14, "1|198:5"), 781: (14, "1|122:5")})
step_panels(775, [776, 777, 778, 780, 782, 783, 784, 785, 803])
panels["779"] = {"cn": "mmo.taskpanel.task775.Taskpanel779", "fn": "taskpanel/tp775"}
panels["781"] = {"cn": "mmo.taskpanel.task775.Taskpanel781", "fn": "taskpanel/tp775"}
scene_row("yishuzhidu4", 775, [776, 793, 777, 778, 779, 780, 781, 782, 783, 784])
scene_row("yishuzhidu5", 775, [777])
scene_row("yishuzhidu1", 775, [779, 781, 783])
scene_row("yishuzhidu3", 775, [779, 781, 783, 785, 803])
scene_row("bite1", 775, [781, 783])
scene_row("feier1", 775, [783, 804, 784])
# 4399's video 最危险即最安全 and 斗智斗勇保名画 (2012) gives both quests word for word, but for the things gathered: the
# video's game asked for 15 普鲁士蓝 and, for the 合金空管, 1 S合金 and 15 电火石; the panels of December 2012 (tp775) count
# 5 普鲁士蓝 and 5 S金属, as the walkthrough of February 2012 did. Those lines are the walkthrough's and the panel's here.
VIKE = 13  # 异星使者维克
talk["187_776_yishuzhidu4"] = xml(cx(BUTLER, R("#username#，不知怎么回事，弗洛拉到现在也没消息。"), ch(R("都已经过去这么长时间了……"), nested=[
    cx(BUTLER, R("不过今天倒是有一位不速之客。")),
    cx(HELLO, R("谁？难道又是达斯特人！"), ch(R("有我在，怕什么！"), nested=[
        cx(BUTLER, R("各位别紧张，是上次过来调查案件的那位警探。"), ch(R("原来是他！他怎么来了？"), nested=[
            cx(BUTLER, R("说是要调查取证，喏~他进屋来了。"), ch(R("是吗。"), action="movie793", taskId=776))]))]))])))
talk["184_793_aftermovie793"] = xml(cx(DETECTIVE, R("屋里屋外都搜了个遍，怎么就是没有发现我要的东西呢。")),
    cx(HELLO, R("哇，好敬业的警探！这么长时间都在一丝不苟地找线索呢！"), ch(R("警探先生，请问你发现了什么吗？"), nested=[
        cx(DETECTIVE, R("听说这小屋迷雾重重，最近还发现了什么惊天秘密。")),
        cx(DETECTIVE, R("如果能找出线索，比如说特殊的图纸啊，说不定就能加薪！说不定还能升职！"), ch(R("…………"), nested=[
            cx(DETECTIVE, R("但是现在看来太困难了。"), ch(R("其实我们前不久确实发现了一个密室。"), nested=[
                cx(DETECTIVE, R("真的吗？快带我去看看。"), ch(R("走，去密室吧！"), action="793_GoToHouseMovie"))]))]))])))
# The video shows no words as they go into the 密室.
talk["1_793_afterGoToHouseMovie"] = xml(cx(HELLO, "", taskId=793))
talk["184_777_yishuzhidu5"] = xml(cx(DETECTIVE, R("哇~满屋都是图纸，满屋都是图纸啊！"), ch(R("…………"), nested=[
    cx(DETECTIVE, R("你们是怎么找到这个宝贝密室的？"), ch(R("运气好啊，随便找找就找到了。"), nested=[
        cx(DETECTIVE, R("我觉得我必须要严肃地告诉你们一些事情。"), ch(R("好吧，你说说看。"), nested=[
            cx(DETECTIVE, R("我觉得这些图纸不能再这样放在这个小屋密室了，必须马上转移！")),
            cx(HELLO, R("转移？！转移到哪里去啊？")),
            cx(DETECTIVE, R("当然是艺术馆啦！这还用说！"), ch(R("可是艺术馆不是更危险吗，才刚刚被小偷光临了。"), nested=[
                cx(DETECTIVE, R("这你就不懂了吧！你要知道，最危险的地方就是最安全的地方呀！")),
                cx(DETECTIVE, R("正是因为艺术馆刚刚被偷，所以暂时才不会有人再去艺术馆偷东西呀！")),
                cx(HELLO, R("好像还真有那么点道理。"), ch(R("不过我们还是先去问问管家的意见吧。"), action="777_GoToAskMovie", taskId=777))]))]))]))])))
talk["187_778_yishuzhidu4"] = xml(cx(BUTLER, R("警探已经调查完了密室小屋吗？有没有找到什么线索。"), ch(R("线索倒是没发现，不过警探说他有一个提议。"), nested=[
    cx(DETECTIVE, R("我希望你能够配合警方，将图纸转移到艺术馆，防止图纸被敌人偷走。")),
    cx(BUTLER, R("警探先生是觉得艺术馆刚刚出事，所以暂时不会有人对艺术馆下手吗？")),
    cx(DETECTIVE, R("正是这样！"), ch(R("哇，管家好聪明。"), nested=[
        cx(BUTLER, R("这件事情稍后再说吧，现在我要马上出门一趟了。"), ch(R("咦？难道出事了？"), nested=[
            cx(BUTLER, R("刚刚收拾屋子时发现少爷的颜料用完了，我得去采集一些做颜料的素材。"), ch(R("这点小事就让我代劳吧！"), nested=[
                cx(BUTLER, R("那真是太感谢了，请帮忙采集5个普鲁士蓝吧。"), ch(R("没问题！"), taskId=778))]))]))]))])))
talk["187_779_yishuzhidu4"] = xml(cx(HELLO, P("快帮管家巴斯采集5个普鲁士蓝吧，可在艺术广场和艺术长廊采集到哦。"), ch(OK)))
talk["187_780_yishuzhidu4"] = xml(cx(BUTLER, R("没想到这么快就把素材收集好了。"), ch(R("小意思。"), nested=[
    cx(BUTLER, R("我刚刚仔细想过了，觉得警探的建议可以采纳。")),
    cx(DETECTIVE, R("那太好了，那我们现在就去把图纸打包起来运过去吧！")),
    cx(BUTLER, R("但是……")),
    cx(HELLO, R("是还有什么顾虑吗？")),
    cx(BUTLER, R("这些图纸都是无价之宝，必须经过严格的密封才能运出去。"), ch(R("这倒也是。"), taskId=780))])))
talk["187_782_yishuzhidu4"] = xml(cx(BUTLER, R("听说合金空管是保护图纸的最好道具，不知你能不能帮忙做一个合金空管。"), ch(R("愿意效劳。"), nested=[
    cx(HELLO, P("去采集制作合金空管所需的材料吧，S金属可在比特区的机械废墟采集到哦。"), ch(OK, taskId=782))])))
talk["187_781_yishuzhidu4"] = xml(cx(HELLO, P("去采集制作合金空管所需的材料吧，S金属可在比特区的机械废墟采集到哦。"), ch(OK)))
talk["187_783_yishuzhidu4"] = xml(cx(BUTLER, R("太好了！有了这些上等材料，就可以做出最好的合金空管了。"), ch(R("总算没白辛苦一场。"), nested=[
    cx(BUTLER, R(f"有了这些材料就可以去找{O}费尔区的村长希普{C}制作合金空管了。"), ch(R("交给我吧！")))])))
talk["67_783_feier1"] = xml(cx(XIPU, R("好久不见了，#username#，今天怎么有空过来玩呀？"), ch(R("呵呵~今天我有事求你呢。"), nested=[
    cx(XIPU, R("没想到我一把老骨头也有派上用场的时候，说吧，什么事？"), ch(R("希望你能帮我们做个合金空管，材料我都带来了。"), nested=[
        cx(XIPU, R("没问题，不过我也需要你的帮忙。"), ch(R("好的！"), action="goto804", taskId=783))]))])))


def _xipu804():
    return cx(XIPU, R("准备好了吗，要开始制作合金空管了哦！"), ch(R("准备好了，开始吧！"), action="panel783"))


talk["67_804_feier1"] = xml(_xipu804())
talk["67_804_panelfailed"] = xml(_xipu804())
talk["67_804_panelwin"] = xml(cx(XIPU, R("看不出来你还挺能干的！"), ch(R("嘻嘻，这下可以回去交差啦！"), taskId=804)))
talk["187_784_yishuzhidu4"] = xml(cx(BUTLER, R("太好了，这样那些珍贵的图纸就能够得到完美的保护了。"), ch(R("那现在就把图纸装进空管运去艺术馆吧。"), nested=[
    cx(BUTLER, R("可是这样不是太显眼了吗？"), ch(R("那怎么办？"), nested=[
        cx(BUTLER, R("听说疯画家米高有一种神奇的隐形颜料，如果能够把这种颜料涂到合金空管上的话，就可以将保密工作做到最好了。"),
           ch(R("哇，这么神！我这就去找疯画家米高。"), action="784_AddArrow", taskId=784))]))])))


def _color803(**kw):
    return cx(MIGAO, R("所以只要将红、绿、蓝三种颜色重叠，就能得到隐形颜料了。"), ch(R("我明白了。"), action="showColor", **kw))


talk["186_785_yishuzhidu3"] = xml(cx(MIGAO, R("哇哦~新的作品产生啦！")),
    cx(MIGAO, R("你们来的正好，我现在灵感如火山一般喷发着，不如画一幅画送你们吧！"),
       ch(R("哇，哈哈，感激不尽啊，那你能不能也帮我们一个小小的忙呢？"), nested=[
        cx(MIGAO, R("你们尽管说！只要我能做到！"), ch(R("能不能借一点隐形颜料给我们呢？"), nested=[
            cx(MIGAO, R("这个容易呀！你知道吗，红光、绿光再加上蓝光，三种光重叠的时候，就能够得到白光。")),
            _color803(taskId=785)]))])))
talk["186_803_yishuzhidu3"] = xml(_color803())
talk["1_803_colorok"] = xml(cx(HELLO, R("颜料制作好了，赶快交给管家巴斯吧。"), ch(R("好的。"), action="removecolor", taskId=803)))

# ---------------------------------------------------------------- 794 斗智斗勇保名画
quest(794, "斗智斗勇保名画", [795, 796, 797, 798, 799, 800, 801, 802], 12, [775], 9, "yishuzhidu4")
step_panels(794, [795, 796, 797, 798, 799, 800, 801, 802])
scene_row("yishuzhidu4", 794, [795])
scene_row("yishuzhidu2", 794, [796, 797, 798, 799, 800])
scene_row("maintown1", 794, [801])
scene_row("maintown2", 794, [802])
talk["187_795_yishuzhidu4"] = xml(cx(BUTLER, R("不错不错！有了这些东西，图纸一定可以顺利到达艺术馆。"), ch(R("功夫没白费啊！"), action="795_takeouttrunk")))
talk["187_795_aftergettrunk"] = xml(cx(BUTLER, R("图纸就拜托你和警探先生了，请务必安全送达，亲手交给馆长阿提斯特。"),
                                       ch(R("交给我你就放心吧！"), taskId=795)))
talk["184_795_yishuzhidu4"] = xml(cx(HELLO, P("完成管家巴斯交代的任务，把东西送到馆长阿提斯特的手上去吧。"), ch(OK)))
talk["185_796_yishuzhidu2"] = xml(cx(ARTIST, R("辛苦你了，年轻人！这年头这么有责任感的孩子不多了！"), ch(R("呵呵~呵呵~哪里哪里。"), action="796_suddenlydark")))
talk["1_796_afterdark"] = xml(cx(HELLO, R("咦，这是怎么回事？为什么警探先生被捉了呢？"), ch(R("我也很迷惑，搞不清状况啊。"), action="796_supergirlcomes")))
talk["1_796_aftercatch"] = xml(cx(HELLO, R("主人快看，是弗洛拉！"), ch(R("弗洛拉，你抓错人了吧，这是警探先生啊！"), nested=[
    cx(FLORA, R("这位可不是先生，这可是位小姐！")),
    cx(HELLO, R("HELLO怎么看他都是“性别为男”啊！"), ch(R("就是啊就是啊"), nested=[
        cx(FLORA, R("你们都被骗了，这位可是我们打过多次交道的菲莉！")),
        cx(HELLO, R("什、什么，居然是菲莉！"), ch(R("真是难以置信！"), action="796_mantowoman"))]))])))
talk["66_796_afterchange"] = xml(cx(FEILI, R("居然用这么脏兮兮的网罩在我身上，快放我下来！")),
    cx(FLORA, R("这网可是特地为你做的呢！")),
    cx(FEILI, R("讨厌！为什么老是被你识破！")),
    cx(FLORA, R("因为我对你的底细一清二楚！"), ch(R("两个女人的战争，好可怕啊！"), action="Task796End", taskId=796)))
talk["66_797_yishuzhidu2"] = xml(cx(FEILI, R("哼，不过你也别太得意了，我可是老早早地就有准备后路。"), ch(R("你还想耍什么花样？"), nested=[
    cx(FEILI, R("哎哟~怎么能这么说呢，这可不是花样，是策略！"), ch(R("你想怎么样？"), action="797_chamberlainecomes"))])))
talk["187_797_aftercomes"] = xml(cx(BUTLER, R("少爷？！你把我家少爷怎么了？！")),
    cx(FEILI, R("你们别着急呀，我只是请他去我家做客了而已嘛！"), ch(R("你到底想怎么样？！"), nested=[
        cx(FEILI, R("只是觉得我们可以做笔交易。我可以放基德回来，不过你们也得放我走。"), ch(R("…………"), nested=[
            cx(FLORA, R("好！我们答应你！"), ch(R("弗洛拉都说好了，我也没什么反对的。"), action="797_boycomeback"))]))])))
talk["188_797_aftercomeback"] = xml(cx(KID, R("那天我本来打算回家，得知艺术馆要举办展览会，就打算过来看看。")),
    cx(KID, R("没想到还没进门，就看到有个像米高的家伙从窗台跳下来，还拖着一幅画。")),
    cx(KID, R("结果我被她发现，为了不让风声泄露，就把我抓了起来！"), ch(R("原来这才是米高出现在录像里的原因！"), action="Task797End", taskId=797)))
talk["66_798_yishuzhidu2"] = xml(cx(FEILI, R("好奇心太重可是不行的哦！还好图纸已经运来了艺术馆，拿到图纸也是功劳一件！"), ch(R("糟糕！图纸要被抢走了！"), nested=[
    cx(BUTLER, R("别担心！图纸什么的根本没有运过来，一切都是为了引菲莉来艺术馆而已。"), ch(R("这、这是怎么回事？"), nested=[
        cx(BUTLER, R("在你们出去采集普鲁士蓝的时候，弗洛拉小姐曾来过小屋告知巴斯警探是菲莉假扮的。")),
        cx(BUTLER, R("这一切都是我和弗洛拉小姐的计划！"), ch(R("呼~总之图纸安全就好。"), nested=[
            cx(FEILI, R("哼，放走基德没关系，没有图纸也没关系！只要那幅画还在手上就行！"), ch(R("把画还回来！"), nested=[
                cx(FEILI, R("哼，小小孩，你以为我会听你的吗？")),
                cx(FLORA, R("不过你又不知道画中的秘密，拿到画又有什么用呢？")),
                cx(FEILI, R("我不知道，难道你又知道？")),
                cx(FLORA, R("我当然知道，那幅画我早就研究得一清二楚。")),
                cx(FLORA, R("你有画，我知道画的秘密，只要你肯在事后还回画，我就把秘密讲给你听，怎么样？"),
                   ch(R("弗洛拉，菲莉阴险狡诈，不能这样便宜了她！"), nested=[
                    cx(FEILI, R("啊哈哈~没想到你弗洛拉也有求我菲莉的一天。")),
                    cx(FEILI, R("那我就勉为其难地答应你吧。"), ch(R("弗洛拉……"), action="798_drawingappears"))]))]))]))]))])))
talk["66_798_afterappear"] = xml(cx(FEILI, R("来来来，告诉我，画的秘密在哪里。")),
    cx(FLORA, R("画的秘密就在于……")),
    cx(FLORA, R("呀~！菲莉，你的脸上什么东西，怎么这么吓人！")),
    cx(FEILI, R("不、不会吧！哎呀，肯定是刚才被那脏兮兮地网给弄的！"), ch(R("夺回画的机会来了！"), action="798_chanceofgetdrawing")))
talk["66_798_aftergetback"] = xml(cx(FEILI, R("弗~洛~拉~！！你这个大骗子！我要跟你一决高下！")),
    cx(FLORA, R("就凭你，还跟我决斗？！")),
    cx(FEILI, R("别小瞧人！科克，你给我出来！"), ch(R("糟糕，科克居然来了！"), action="798_flyshipcomes")))
talk["66_798_aftership"] = xml(cx(FEILI, R("多克特的亚比真是没用！还是让利飞来解决你们吧！")),
    cx(FLORA, R("那种小角色我就不出手啦，#username#，交给你啦！"), ch(R("没问题，放马过来吧！"), action="798_readytofightfox", taskId=798)))


def _feili799():
    return cx(FEILI, R("我现在很生气，你最好不要插手我和弗洛拉之间的事情！"),
              ch(R("想跟弗洛拉打？先过我这关吧！"), action="799_fightfox"), ch(R("我再准备一下。")))


talk["66_799_yishuzhidu2"] = xml(_feili799())
talk["66_799_fightfail"] = xml(_feili799())
talk["66_800_yishuzhidu2"] = xml(cx(FEILI, R("弗洛拉你给我记住！我不会这么轻易放过你的！")),
    cx(FLORA, R("随时欢迎你来找茬！"), ch(R("…………"), action="800_goaway")))
talk["185_800_aftergo"] = xml(cx(ARTIST, R("一场恶战结束了！名画也回来了！展览会能如期开幕了！我的馆长之位也能保住了！"), ch(R("这可是太好了！"), nested=[
    cx(KID, R("其实这幅名画是先父的作品，这次画能回来，真是太感谢了！"), ch(R("哈哈哈~这是我们该做的！"), nested=[
        cx(FLORA, R("可是这幅画看起来很不一般，基德，你能告诉我们画里的秘密吗？")),
        cx(HELLO, R("什么？！弗洛拉，你不是说你知道这幅画的秘密吗？"), ch(R("笨蛋HELLO，那是弗洛拉骗菲莉的啦。"), nested=[
            cx(KID, R("哈哈！其实这幅画并没有什么秘密。")),
            cx(KID, R("这幅画之所以看起来这么有灵性，是因为当年先父画它的时候将一块灵石嵌入在内。"), ch(R("灵石？"), action="800_shinepieceappear"))]))]))])))
talk["1_800_afterclick"] = xml(cx(HELLO, R("让HELLO仔细看看……")),
    cx(HELLO, R("嗯……如果没有感觉错的话，这幅画里有着辉之碎片的气息。"), ch(R("什么？！辉之碎片居然在这幅画里。"), nested=[
        cx(KID, R("辉之碎片？那是什么？")),
        cx(FLORA, R("如果可以的话，能将这幅画里的辉之碎片交给我们吗？")),
        cx(KID, R("嗯……我想没关系，父亲会体谅我的。"), ch(R("太好了！"), nested=[
            cx(HELLO, R("太好了，又找到了一片辉之碎片。"), ch(R("我们这就回去融合它！弗洛拉，跟我们一起回奥拉星吧。"), nested=[
                cx(FLORA, R("不，你们先回去吧，我还有很多事情需要去调查。告诉星球上的人们，我一切安好。"),
                   ch(R("好吧，希望你的调查一切顺利。"), taskId=800))]))]))])))
talk["13_801_afterfuse"] = xml(cx(VIKE, R("什么？！你说你在艺术之都碰上了弗洛拉？！这是真的吗？！")),
    cx(VIKE, R("真是感谢上苍，弗洛拉还活着，这真是太让人激动了！"), ch(R("是啊，我开始的时候也不敢相信呢！"), nested=[
        cx(VIKE, R("这真是太好了，快把这个好消息告诉司令官麦哲伦吧！"), ch(R("向指挥中心出发吧！"), taskId=801))])))
talk["9_802_maintown2"] = xml(cx(CHIEF, CHIEF_GREETING, ch("斗智斗勇保名画", taskId=802)))


# ================================================================ 发明岛 (area 10): 811, 820, 827, 861, 868, 893
# Words: 4399's walkthrough videos 12.17新区发明岛的辉之碎片任务 (December 2011), 发明家联盟大赛2, 暴风雨般的连战 and 寻找武器基地; the walkthroughs 15939 … 15956
# (28 February 2012) for the rest. Scripts taskext/task811 … task893 (game/).
# Places: inventisland1 发明港口, inventisland2 发明城, inventisland3 实验室, inventisland4 发明中心, inventisland5 武器基地.
FAINT, NEWTON, KITE_MAN, FRANKLIN, CAPTAIN, NEWTON_GUN = 204, 205, 206, 207, 209, 211

# ---------------------------------------------------------------- 811 初入发明岛
quest(811, "初入发明岛", [812, 813, 814, 815, 817, 818, 819], 11, [150], 10, "inventisland1")
step_panels(811, [812, 814, 815, 817, 818, 819])
scene_row("inventisland1", 811, [812, 813, 814, 815, 818, 819], [811])
scene_row("inventisland2", 811, [817, 818])
scene_row("inventisland3", 811, [817])
# 4399's video 12.17新区发明岛的辉之碎片任务 (December 2011) gives 初入发明岛 and 放风筝的人 word for word. Then 弗朗科林
# sent the player to 雷鸣大陆 for 15 电磁石 and a 雷磁石; in the scripts of December 2012 he only asks for the 零件 his kite
# lost (picked up in the room): that line is lost, and the panel's text stands for it. 纽顿 says goodbye as the film of
# his going back plays (the video: a little earlier, before the stones).
start["204_811_inventisland1"] = xml(cx(HELLO, R("喂，你还好吧，喂~醒醒啊~！"), ch(R("看样子是晕倒了啊。"), starterId=811)))
talk["204_813_inventisland1"] = xml(cx(HELLO, R("听说人如果晕倒了，掐他的人中就能够让他醒过来。"), ch(R("好办法，我试试。"), action="movie813_1")))
talk["205_813_aftermovie813_1"] = xml(cx(NEWTON, R("你们干嘛掐我脸，知不知道这样很疼啊！")),
    cx(HELLO, R("没办法，谁让你自己晕倒了呢。"), ch(R("我们可是救你来着！"), nested=[
        cx(NEWTON, R("真的？我晕倒了？让我回想一下……"), ch(R("…………"), action="movie813_2"))])))
talk["1_813_aftermovie813_2"] = xml(cx(HELLO, R("HELLO怎么觉得这个故事有点耳熟。")),
    cx(NEWTON, R("哈哈！误会解开了，心情很舒畅！我叫纽顿，是一名科学家，很高兴认识你们，你们从哪里来，到哪里去啊？"),
       ch(R("我们从奥拉星来的，来这里寻找辉之碎片。"), action="goto814", taskId=813)))
talk["205_814_inventisland1"] = xml(cx(NEWTON, R("不过我正在设计一个很牛的武器哦，想不想参与呀？"), ch(R("好像有点意思啊。"), nested=[
    cx(NEWTON, R("在刚才回忆的瞬间，我发现即使是一个苹果，也是有很大威力的。")),
    cx(NEWTON, R("如果制造出一个能发射苹果的炮弹，就能让苹果的威力加倍！"), ch(R("没错。"), nested=[
        cx(NEWTON, R("怎么样，有没有兴趣跟我合作，制造出一个宇宙无敌的苹果智能炮。"), ch(R("听名字怎么感觉怪怪的……"), nested=[
            cx(NEWTON, R("像这种充满创意又绿色环保的武器，一定能获得今年的宇宙首届发明家联盟赛的冠军！")),
            cx(NEWTON, R("像这种一举成名的好机会，还犹豫什么呢！"),
               ch(R("话都说到这个份上了，只好勉为其难地答应了。"), action="goto815", taskId=814))]))]))])))
talk["205_815_inventisland1"] = xml(cx(NEWTON, R("要的就是这句话！现在就行动吧！"), ch(R("要怎么做呢？"), nested=[
    cx(NEWTON, R("原料是最重要的，先去摘点苹果来吧！"), ch(R("没问题！"), nested=[
        cx(NEWTON, R("点击苹果树就可以摘苹果了哦，你要加油呀！"), ch(R("交给我吧！"), action="pickapple"))]))])))
talk["205_815_afterpickuppane1"] = xml(cx(NEWTON, R("这么快就摘到五个啦，好厉害！不过，树上还有三个呢。"), ch(R("哪里？我怎么没看到。"), nested=[
    cx(NEWTON, R("被树叶和树枝遮住了，很难摘到呢，不如你去实验室借点工具，把最后三个也摘下来吧。")),
    cx(NEWTON, R("穿过发明城就能到达实验室了哦！"), ch(R("那我去了！"), action="removeApple", taskId=815))])))
talk["90_817_inventisland3"] = xml(cx(HELLO, R("哇，是诺贝尔，他怎么会在这里？"), ch(R("我也很好奇。"), nested=[
    cx(NOBEL, R("这不是#username#吗，好长一段时间没见到你们了。")),
    cx(HELLO, R("你不是应该在比特区吗，怎么跑这里来了？")),
    cx(NOBEL, R("像宇宙首届发明家联盟赛这种顶级赛事，我怎么有错过它的理由。"), ch(R("确实啊。"), nested=[
        cx(NOBEL, R("你们跑来这个实验室，应该是有什么事吧。"), ch(R("你不提醒我都要忘了，我们是来借点工具的。"), nested=[
            cx(NOBEL, R("工具？什么工具啊？"), ch(R("我们想摘树上的苹果，可是树枝和树叶太碍事了。"), nested=[
                cx(NOBEL, R("这好办！我这有把很锋利的剪刀，对你们一定有用。"), ch(R("太棒了！"), nested=[
                    cx(HELLO, R("我们赶快回去摘苹果吧！"), ch(R("好的！"), action="817_showArrow", taskId=817))]))]))]))]))])))
talk["205_818_inventisland1"] = xml(cx(NEWTON, R(f"太好了，有了这把剪刀，{O}摘那些被枝叶挡住的苹果{C}就完全不是问题了。"), ch(R("没错！"), action="showSS")))
talk["205_818_afterapple"] = xml(cx(NEWTON, R("苹果总算是凑够数了，接下来就可以开始制作炮身了。"), ch(R("赶快开始吧。"), action="goto819", taskId=818)))
talk["205_819_inventisland1"] = xml(cx(NEWTON, R("嗯，这边要这样装，那边要那样摆……")),
    cx(NEWTON, R("哦不对不对，放错了位置，咦，到底要怎么弄才好呢？"), ch(R("你到底会不会啊？"), action="movie819_1")))
talk["205_819_aftermovie819_1"] = xml(cx(NEWTON, R("费了九牛二虎之力，终于搞好了这门苹果智能炮。"), ch(R("你确定这门炮没问题吗？"), nested=[
    cx(NEWTON, R("你不相信我的能力么？")),
    cx(NEWTON, R("好，那就让你见识一下苹果智能炮的威力吧！"), ch(R("总觉得很危险啊。"), action="movie819_2"))])))
talk["205_819_aftermovie819_2"] = xml(cx(NEWTON, R("好像闯祸了啊，怎么办？"), ch(R("早就说过了叫你小心嘛！"), nested=[
    cx(NEWTON, R("我本来还对自己的武器很有信心的。"), ch(R("还是赶快去看看那人受伤了没吧。"), action="819_showArrow", taskId=819))])))

# ---------------------------------------------------------------- 820 放风筝的人
quest(820, "放风筝的人", [821, 822, 823, 824, 825, 826], 12, [811], 10, "inventisland2")
step_panels(820, [821, 822, 824, 825, 826])
panels["823"] = {"cn": "mmo.taskpanel.task820.Taskpanel823", "fn": "taskpanel/tp820"}
scene_row("inventisland2", 820, [821, 822, 823, 824])
scene_row("inventisland3", 820, [825, 826])
talk["206_821_inventisland2"] = xml(cx(KITE_MAN, R("啊，头好晕，眼睛里看到的都是星星……"), ch(R("你、你还好吧……"), nested=[
    cx(KITE_MAN, R("我、我本来正在老老实实放风筝……"), ch(R("放风筝？"), action="821_flyingkite"))])))
talk["1_821_afterflying"] = xml(cx(HELLO, R("真是太悲剧了！"), ch(R("我也这么觉得。"), nested=[
    cx(HELLO, R("风筝？是说他身边这个东西吧。"), ch(R("别担心，风筝就在你旁边呢。"), action="821_Task821End", taskId=821))])))
# Until he gives his name he is 被苹果砸中的人 (206), as in the video.
talk["207_822_inventisland2"] = xml(cx(NEWTON, R("对、对不起，那个苹果是我的武器发射出来的，没想到居然打中了人……")),
    cx(KITE_MAN, R("那个苹果是你的武器发射出来的么，很厉害啊，能打这么远！")),
    cx(NEWTON, R("是啊，很厉害吧！我想用这个武器赢得比赛冠军啊！")),
    cx(HELLO, R("这人真大方，被苹果砸了不仅没生气，还夸纽顿的武器厉害！"), ch(R("科学家什么的，果然不是靠常理能够明白的人啊！"), nested=[
        cx(KITE_MAN, R("我叫弗朗科林，也是来参加这次发明家联盟大赛的人。")),
        cx(FRANKLIN, R("本来以为自己做的东西已经很厉害了呢，没想到碰上对手了。"), ch(R("对手？是指纽顿吗？"), nested=[
            cx(NEWTON, R("被人这样夸奖还真是有点害羞啊。"), ch(R("…………"), action="822_showNextTalk", taskId=822))]))])))
talk["207_823_inventisland2"] = xml(cx(HELLO, R("主人，你说那只风筝是用来干嘛的呀？"), ch(R("不知道呢。"), nested=[
    cx(FRANKLIN, R("这可不是一只普通的风筝，这可是我想用来参加比赛的武器。"), ch(R("武器？！还真没看出来。"), nested=[
        cx(FRANKLIN, R("这可是我充满创意的脑袋才能想出来的点子。")),
        cx(FRANKLIN, R("我想利用这只特殊的风筝发明一种叫“风筝雷电射线”的东西。")),
        cx(FRANKLIN, R("这种射线，杀伤力很强的哦！远程攻击威力一定非常强大！"), ch(R("哇，听起来好有意思啊！"), nested=[
            cx(FRANKLIN, R("可是现在风筝坏了，比赛又马上要开始了，真怕修不好风筝，错过了比赛啊！"), ch(R("没关系啊，我来帮助你！"), nested=[
                cx(FRANKLIN, R("真的吗？真是求之不得啊！"), ch(R("反正我也正闲着，而且你的想法听起来这么有意思，很吸引我啊！"), nested=[
                    cx(HELLO, P("去发明城帮弗朗科林修复风筝吧。"), ch(OK, action="823_showCatch"))]))]))]))]))])))
talk["207_824_inventisland2"] = xml(cx(FRANKLIN, R("这下有百分之五十的希望能够赶上比赛了！"), ch(R("啥？我这么辛苦才只有百分之五十的希望？"), nested=[
    cx(FRANKLIN, R("因为风筝上的远程瞄准器被苹果砸坏了啊，这可是瞄准目标的必备道具啊！"), ch(R("这下可怎么办呢？"), nested=[
        cx(FRANKLIN, R("听说最近发明岛请来了一位比特区的计算天才，也许他能够帮我修好远程扫描器。"), ch(R("比特区的计算天才？是诺贝尔吗？"), nested=[
            cx(FRANKLIN, R(f"对，就是他！{O}去实验室{C}找诺贝尔帮忙吧！"), ch(R("嘿~我和他老熟人了，这种小事轻松搞定的啦！"), nested=[
                cx(NEWTON, R("这样我也能安心回发明港口继续研究我的武器了，后会有期！"), ch(R("嗯，我会再去看你的。"), action="824_showMovie"))]))]))]))])))
talk["1_824_secondTalk"] = xml(cx(HELLO, "", action="824_showGuide", taskId=824))
talk["90_825_inventisland3"] = xml(cx(NOBEL, R("怎么样？剪刀好用吗？苹果摘到了吗？"), ch(R("哈哈，托你的福，我们摘了满满一包苹果。"), nested=[
    cx(NOBEL, R("我设计出来的剪刀，自然是一等品！"), ch(R("你这么厉害，接下来的这件事情也一定难不倒你啦！"), nested=[
        cx(NOBEL, R("哦？又有什么事情？")),
        cx(HELLO, R("这个远程瞄准器不小心被苹果砸坏了，想让你帮忙修一下。"), ch(R("这可是关系到能不能参加比赛的大事啊！"), nested=[
            cx(NOBEL, R("远程瞄准器？好像很有意思啊~让我看看。")),
            cx(NOBEL, R("修好它是没问题啦，不过你先帮我稍微校准一下吧。"), ch(R("好的。"), action="826_resetitem", taskId=825))]))]))])))


def _reset826():
    return cx(HELLO, P("去校准瞄准器吧。"), ch(OK, action="826_resetitem"))


talk["90_826_inventisland3"] = xml(_reset826())
talk["90_826_resetfail"] = xml(_reset826())
talk["90_826_resetsucc"] = xml(cx(NOBEL, R("你也挺有两下子的嘛！"), ch(R("小意思小意思，哈哈哈哈！"), nested=[
    cx(NOBEL, R("不过我还需要对这个机器进行进一步的休整，需要花费多一点时间。"), ch(R("行，你修好了告诉我一声。"), taskId=826))])))

# ---------------------------------------------------------------- 827 热火朝天的赛前准备
quest(827, "热火朝天的赛前准备", [828, 829, 830, 831, 832, 833, 834, 835, 836, 837, 867, 838], 12, [820], 10, "inventisland3",
      {837: (14, "1|166:8,167:1,123:4")})
step_panels(827, [828, 829, 830, 831, 832, 833, 834, 835, 836, 867, 838])
panels["837"] = {"cn": "mmo.taskpanel.task827.Taskpanel837", "fn": "taskpanel/tp827"}
scene_row("inventisland3", 827, [828, 836, 837, 867, 838])
scene_row("inventisland2", 827, [828, 829, 833, 834, 835])
scene_row("inventisland1", 827, [829, 830, 831, 832])
# 4399's video 发明家联盟大赛2 (2012) gives 热火朝天的赛前准备 and 谜之老头 word for word; the gathering of the 零件's
# materials is cut from it (诺贝尔 clicked meanwhile: his and 研究员ET's words that sent the player).
talk["90_828_inventisland3"] = xml(cx(NOBEL, R("这世上可没有我修不好的机器，这里调整一下……这里再校准一下……")),
    cx(NOBEL, R("喏，给你，这东西终于修好了。"), ch(R("你真是太厉害了！"), nested=[
        cx(NOBEL, R("赶紧拿去给这东西的主人吧，我觉得这东西很不错，说不定能够夺冠哦！"),
           ch(R("弗朗科林听到的话一定会很高兴的。"), action="828_findkite", taskId=828))])))
talk["207_829_inventisland2"] = xml(cx(FRANKLIN, R("哎！看样子是要赶不上这次的发明大赛了……")),
    cx(HELLO, R("主人，弗朗科林好像很郁闷啊，赶快把东西拿给他让他高兴一下吧。"), ch(R("喂！弗朗科林，看，这是什么？"), nested=[
        cx(FRANKLIN, R("啊，远程瞄准器！是我的远程瞄准器！")),
        cx(FRANKLIN, R("太感谢你们了啊！在我快要绝望的时候给我带来了希望！"), ch(R("小事啦，都是浮云，何足挂齿啊！"), nested=[
            cx(FRANKLIN, R("只要有远程瞄准器，我的武器就有希望了！")),
            cx(FRANKLIN, R("到时候拿下了第一名，一定第一个告诉你！"),
               ch(R("哈哈哈！好啊！其实我想说……拿到再说啊！"), action="829_findniu", taskId=829))]))])))
talk["211_830_inventisland1"] = xml(cx(NEWTON_GUN, R("你终于来了，我等你等到苹果又掉了。"), ch(R("什么事啊，你看起来那么开心。"), action="830_appleshow")))
talk["211_830_aftershowapple"] = xml(cx(NEWTON_GUN, R("我的超级无敌砸晕你苹果智能炮终于做好啦，当然开心啦！"),
                                        ch(R("好……长的名字。你确定它是智能的？？不会乱扔苹果了？？"), taskId=830)))


def _apple831():
    return cx(NEWTON_GUN, R("你真是太了解我了，就是帮我砸晕你啊！怎么样，你不敢？"), ch(R("咳咳……这个谁砸晕谁还说不定吧。"), action="831_fightapple"))


talk["211_831_inventisland1"] = xml(cx(NEWTON_GUN, R("不会不会，绝对不会，我保证这次一定是个能砸晕你的大炮！"),
                                       ch(R("谢啦谢啦！砸晕我就不必了，浪费苹果很大罪的。"), nested=[_apple831()])))
talk["211_831_applefail"] = xml(_apple831())
talk["211_832_inventisland1"] = xml(cx(NEWTON_GUN, R("没想到……。")),
    cx(NEWTON_GUN, R("被砸晕的竟然是我！！！！！！"), ch(R("输了我不要紧，不要输了你自己。"), nested=[
        cx(NEWTON_GUN, R("高人！果然是高人才能说出这么高深的话。"), ch(R("这个……很高深吗？"), nested=[
            cx(NEWTON_GUN, R("对！我不能输了自己，我可是想要夺冠的，这种程度可不行，我要为了胜利全身心投入！")),
            cx(NEWTON_GUN, R("对了，不知弗朗科林的武器做得怎么样了，你能帮我去看看吗？"),
               ch(R("你不说我也正想去看呢！"), action="832_findagain", taskId=832))]))])))
talk["207_833_inventisland2"] = xml(cx(FRANKLIN, R("哈哈哈，小奥拉，你来的真是时候，我的武器正好大功告成了！"), ch(R("就是这只风筝吗？！"), action="833_kiteshow")))
talk["207_833_aftershowkite"] = xml(cx(FRANKLIN, R("嘿嘿！它可不是普通的风筝！"), ch(R("怎么看，都是一只非常普通的风筝啊！"), taskId=833)))


def _kite834():
    return cx(FRANKLIN, R("你可别小瞧它！来比试一下就知道它有多厉害了！"), ch(R("嘿嘿！比就比！"), action="834_fightkite"))


talk["207_834_inventisland2"] = xml(_kite834())
talk["207_834_kitefail"] = xml(_kite834())
talk["207_835_inventisland2"] = xml(cx(FRANKLIN, R("会输给你证明这武器还远远不行啊，看来还得继续加强它！"), ch(R("期待下次跟你的武器的比试哦。"), action="835_etcomes")))
# 研究员ET's coming is a film with words in bubbles (the video): the talk after it.
talk["1_835_aftercomes"] = xml(cx(HELLO, R("主人，诺贝尔不是武器方面的专家吗，他可能会有办法！"), ch(R("对，要不我们去找找诺贝尔吧。"), nested=[
    cx(FRANKLIN, R("对，之前我的远程瞄准器也是诺贝尔修好的，这家伙很厉害的！")),
    cx(ET, R("那太好了，我们快去找他吧。"), ch(R("好，就一起过去吧。"), action="835_findnuo", taskId=835))])))
talk["90_836_inventisland3"] = xml(cx(NOBEL, R("见到你就意味着见到挑战啊！")),
    cx(ET, R("你一定就是诺贝尔了！传闻你是个帅气的科学天才，果然啊果然！")),
    cx(NOBEL, R("让我想想，你刚才称赞我的话用了三个形容词，让我计算一下它的真实性吧！"),
       ch(R("这个……不如先帮研究员ET解决问题吧。"), action="836_presolve")))
talk["1_836_knownessnpc"] = xml(cx(HELLO, R("哇，这么多公式！！诺贝尔的脑子要开始高速运转了。"),
                                   ch(R("！&……*……&%￥￥！#%@！完全看不懂。"), action="836_endsolve")))


def _materials837(**kw):
    return [cx(ET, R(f"嗯，零件材料需要{O}雷鸣大陆的8个电离粒子和1个雷磁石，比特区的4个数据流{C}作为材料。")),
            cx(NOBEL, R("材料的采集就交给你了，#username#，早去早回啊。"), ch(R("我？怎么又是我？好吧，我去就我去吧。"), **kw))]


talk["149_836_aftersolve"] = xml(cx(ET, R("难道？？已经算出来了！！真的吗？"), ch(R("科学界可没有诺贝尔办不到的事情哦。"), nested=
    _materials837(action="836_showNextTalk", taskId=836))))
talk["90_837_inventisland3"] = xml(*_materials837())
talk["149_867_inventisland3"] = xml(cx(ET, R("太好了，这样就可以开始制作那几个麻烦的零件了。"), action="867_showNextTalk", taskId=867))


def _questions838():
    return cx(NOBEL, R("嗯，不如这样吧，如果接下来的几个问题你能答上来，我就帮你调配！"), ch(R("行，我一定会努力答出你的问题的。"), action="838_questions"))


talk["90_838_inventisland3"] = xml(cx(NOBEL, R("采集材料只是第一步，接下来我们要调配好材料的比例。"), ch(R("要怎样调配？"), nested=[
    cx(NOBEL, R("你想知道？可我总觉得不能这么轻易就告诉你啊。"), ch(R("不是吧，我们现在可是很需要你的秘方啊。"), nested=[_questions838()]))])))
talk["90_838_questionfail"] = xml(_questions838())
talk["90_838_questionsucc"] = xml(cx(NOBEL, R("果然是个聪明人，说话算话，我要来调配啦！"), ch(R("谢谢你！"), action="838_readytomix")))
talk["149_838_aftermix"] = xml(cx(ET, R("好开心，开心得都要掉眼泪了！"), ch(R("这下大家都能如期参加比赛啦！"), taskId=838)))

# ---------------------------------------------------------------- 861 谜之老头
quest(861, "谜之老头", [862, 863, 864, 865, 866], 12, [827], 10, "inventisland3")
step_panels(861, [862, 863, 864, 865, 866])
scene_row("inventisland3", 861, [862, 863, 864, 865])
scene_row("inventisland2", 861, [866])
scene_row("inventisland4", 861, [866])
talk["149_862_inventisland3"] = xml(cx(ET, R("有了这些零件，我现在就能把这武器给做出来了。"), ch(R("我很想看看这武器到底长什么样！"), action="862_weaponshow")))
talk["149_862_afterweapon"] = xml(cx(ET, R("没想到做出来以后这么酷，实在是不枉费我的一番心血啊。"), ch(R("这么棒的设计你是怎么想出来的？"), nested=[
    cx(ET, R("不是，是我在路边偶然遇见的一个老头送给我的。"), ch(R("一个老头？"), action="862_oldmanshow"))])))
talk["149_862_afteroldman"] = xml(cx(ET, R("身为一个科学家，那个老头怎么都不忍心浪费这么好的设计图，于是决定把它送给我，希望我能制造出这个武器。"),
                                     ch(R("原来是这样。"), action="862End", taskId=862)))
talk["149_863_inventisland3"] = xml(cx(ET, R("现在武器制造成功了，也算是没有辜负那人对我的期望。")),
    cx(HELLO, R("HELLO总觉得事情怪怪的，好像整件事情散发着一股不祥的气息。"), ch(R("能不能把那张图纸给我们大家看一看？"), action="863_papershow")))
talk["1_863_knowpaper"] = xml(cx(HELLO, R("……这是怎么回事？为什么那里的图纸会出现在这里？"), action="863_npccomes"))
talk["187_863_aftercomes"] = xml(cx(BUTLER, R("出大事了！出大事了！"), ch(R("怎么了？"), nested=[
    cx(BUTLER, R("密室里的图纸，在一夜之间全部消失不见了！"), ch(R("什么？！怎么会这样？！"), nested=[
        cx(BUTLER, R("这确实让人匪夷所思。咦？！这张图纸……")),
        cx(BUTLER, R("图纸？！图纸怎么会在这里？！这是谁的图纸？！"), taskId=863)]))])))


def _butler864():
    return [cx(BUTLER, R("原来是你偷的图纸，看我教训你这个小子！"), ch(R("等等！等等！我觉得中间有误会！"), nested=[
        cx(HELLO, R("主人，不行啊，管家巴斯太生气了，完全听不到我们讲话了。"), ch(R("只好帮研究员ET接下这场战斗了。"), action="864_fightnpc"))]))]


talk["187_864_inventisland3"] = xml(*_butler864())
talk["187_864_npcfail"] = xml(*_butler864())
talk["187_865_inventisland3"] = xml(cx(BUTLER, R("奥拉星的小英雄为什么要包庇偷图纸的犯人？！"), ch(R("这里面有误会，你冷静下来听我说。"), nested=[
    cx(BUTLER, R("好，我就给你个机会。")),
    cx(HELLO, R("其实研究员ET手上的这张图纸是他从别人那里得来的。"), ch(R("对，是一个老头送给他的。"), nested=[
        cx(BUTLER, R("老头？什么老头？")),
        cx(ET, R("让我回忆一下……"), ch(R("我们很想知道是怎样的老头哦！"), action="865_remembernpc"))]))])))
talk["187_865_afterremember"] = xml(cx(BUTLER, R("话说这个老头，好像我外出时也碰到了呀，那时候就觉得他举止奇怪。"), ch(R("难道是某个明星？？！！"), nested=[
    cx(BUTLER, R("让我想想……")),
    cx(HELLO, R("啊！HELLO知道了！那个老头很可能是多克特！"), ch(R("没错！这个可能性很大！"), nested=[
        cx(NOBEL, R("达斯特人的出现绝对不会是偶然，绝对是有预谋的。")),
        cx(NOBEL, R("听说这届的发明家联盟大赛请了星际警队维持治安，我觉得可以向星际警队寻求帮助。")),
        cx(NOBEL, R("星际警队的队长就在发明中心。"), ch(R("好，那我们就去找星际警队的队长。"), action="865_findheader", taskId=865))]))])))
talk["184_866_inventisland4"] = xml(cx(HELLO, R("我们是来找星际警队的队长寻求帮助的。")),
    cx(DETECTIVE, R("不好意思，队长现在外出，暂时无法回来。"), ch(R("不会吧，这么不凑巧。"), nested=[
        cx(DETECTIVE, R("队长回来后我会告诉他曾经有人来找他的。"), ch(R("好的，谢谢。"), taskId=866))])))

# ---------------------------------------------------------------- 868 暴风雨般的连战
quest(868, "暴风雨般的连战", [869, 870, 871, 872, 873, 874, 875, 876, 877, 878, 880, 881], 12, [861], 10, "inventisland4")
step_panels(868, [869, 870, 871, 872, 873, 874, 875, 876, 877, 878, 880, 881])
scene_row("inventisland4", 868, [869, 870, 871, 872, 873, 874, 877, 878, 880, 881])
scene_row("inventisland3", 868, [875, 876])
scene_row("inventisland2", 868, [875, 877])
# 4399's video 暴风雨般的连战 (2012, blurred) gives the quest word for word but for one line of 多克特's the blur hides (after
# "我多克特又来了": he calls the player a 小毛孩; left out with its answer). The fight with the 黑王子's 雷帝神 ends the step
# win or lose, as in the video.
talk["184_869_inventisland4"] = xml(cx(DETECTIVE, R("队长欢迎回来！"), ch(R("来的真是时候。"), action="movie870_1")))
talk["209_870_inventisland4"] = xml(cx(DETECTIVE, R("报告……报告队长，这些人说想要寻求帮助。")),
    cx(CAPTAIN, R("哦？什么事？")),
    cx(HELLO, R("是这样的……")),
    cx(HELLO, R("（把小屋图纸失窃，管家巴斯和研究员ET遇到怪老头的事情向警探队长讲了一遍。）")),
    cx(CAPTAIN, R("我以为是什么大事，这种不足挂齿的事情就别来麻烦警队了，我们可不是保姆。"), ch(R("居然说是小事？！"), nested=[
        cx(HELLO, R("名画家小屋的图纸可都是非常重要的武器设计图，这可不是小事！"), ch(R("对，绝对不能掉以轻心！"), nested=[
            cx(CAPTAIN, R("我可没这闲工夫，你们请便吧！"), ch(R("什么？！"), action="movie870_2"))]))])))
talk["46_870_aftermovie870_2"] = xml(cx(DOCTER, R("呀，好久不见，我多克特又来了！"), ch(R("你出现绝对没好事！"), nested=[
    cx(DOCTER, R("生气了？哈哈，果然只是个小毛孩，稍微挑衅一下就暴走了！"), ch(R("你这混蛋！！是想找架打吗？"), action="goto871", taskId=870))])))
talk["184_871_inventisland4"] = xml(cx(DETECTIVE, R("请你注意你说话的态度，不然我就以“人身攻击”罪逮捕你！"),
                                       ch(R("哈？你搞清楚，到底是谁攻击谁啊？！"), action="goto872", taskId=871)))


def _detective872():
    return cx(DETECTIVE, R("看来你并无悔改之意，只好将你拿下了。"), ch(R("休想。"), action="fight872"), ch(R("等等，我再想一下。")))


talk["184_872_inventisland4"] = xml(_detective872())
talk["184_872_failed"] = xml(_detective872())


def _docter873():
    return cx(DOCTER, R("哟，小毛孩，你训练的亚比很厉害嘛，敢不敢跟我的亚比打一场？"), ch(R("来打啊，谁怕谁！"), action="fight873"), ch(R("给我点时间准备一下。")))


talk["46_873_inventisland4"] = xml(_docter873())
talk["46_873_failed"] = xml(_docter873())
talk["46_874_inventisland4"] = xml(cx(DOCTER, R("我居然会输给一个小毛孩，人生真是无常啊！"), ch(R("正义必胜！"), action="movie874_1")))
talk["1_874_aftermovie874_1"] = xml(cx(HELLO, R("这下可糟糕了，没有它们你们就不能参加这次的大赛了！"), ch(R("赶紧去找找吧！"), nested=[
    cx(DOCTER, R("哈哈哈！不用那么麻烦了，我知道那些武器在哪。"), ch(R("这是什么意思？"), action="movie874_2"))])))
talk["1_874_aftermovie874_2"] = xml(cx(DOCTER, R("你们现在赤手空拳，没有从我这夺回武器的能耐哦！"), ch(R("你……！！"), action="movie874_3")))
talk["46_874_aftermovie874_3"] = xml(cx(DOCTER, R("怎么，害怕得不敢动了吗？")),
    cx(HELLO, R("主人，我们先撤退到实验室去找诺贝尔，他既然说有办法，那就一定有办法。"), ch(R("说的没错。"), action="End874", taskId=874)))
talk["90_875_inventisland3"] = xml(cx(NOBEL, R("你们这群笨蛋，和达斯特人这样硬碰硬的话，你们只有吃亏的份。"), ch(R("可是他们太过分了！"), nested=[
    cx(NOBEL, R("就我对达斯特人的了解来说，他们一定还有别的什么阴谋，不可能只是夺走大家的武器这么简单的事。"), ch(R("什么？那该怎么办？"), nested=[
        cx(NOBEL, R("在修理远程瞄准器时，我顺便给自己做了一件武器，我想大概能派上用场。"), ch(R("真的吗？是什么武器？"), nested=[
            cx(NOBEL, R("是一种能发射隐形粒子的狙击器，利用了远程瞄准器的原理。")),
            cx(NOBEL, R("这把狙击器的镜片是由特殊材质构成，可以通过墙面看到发明中心的情况，隐形粒子也能够无视墙的阻力，穿透这面墙，给予最强力的攻击。"),
               ch(R("那太好了！"), action="goto876", taskId=875))]))]))])))


def _sniper876():
    return [cx(NOBEL, R("但是目前这个狙击器还没有完全完成，你们使用的时候一定要小心！"), ch(R("我知道了。"), nested=[
        cx(NOBEL, R(f"你可以{O}点击鼠标左键进行瞄准{C}，就像当时修复校准瞄准器一样。")),
        cx(NOBEL, R(f"但是目前这个武器每次只能装入五个隐形粒子，所以最好能{O}在五个隐形粒子使用完之前将那三个武器打倒{C}。"),
           ch(R("好的，我知道了。"), action="shootGame"))]))]


talk["90_876_inventisland3"] = xml(*_sniper876())
talk["90_876_failed"] = xml(*_sniper876())
talk["90_876_ok"] = xml(cx(NOBEL, R("没想到你还是神枪手。"), ch(R("哈哈哈，哪里哪里。"), nested=[
    cx(NOBEL, R("快去发明中心吧，达斯特人现在肯定正目瞪口呆着呢。"), ch(R("好，我这就去！"), action="End876", taskId=876))])))
talk["46_877_inventisland4"] = xml(cx(DOCTER, R("我的武器！我的武器怎么都突然就坏了！！")),
    cx(HELLO, R("嘿嘿，主人，看来多克特完全不知道发生了什么啊，诺贝尔的武器真不错。"), ch(R("诺贝尔太厉害了。"), nested=[
        cx(DOCTER, R("哼，一定是你们暗中做了什么手脚！"), ch(R("做了也不告诉你。"), action="goto878", taskId=877))])))
talk["209_878_inventisland4"] = xml(cx(CAPTAIN, R("你们闹够了没有？"), ch(R("不把武器夺回来我誓不罢休。"), nested=[
    cx(CAPTAIN, R("看来不得不用暴力让你冷静一下了。"),
       ch(R("哼，没想到警队竟然是站在达斯特人一边的！"), action="fight878"), ch(R("我准备一下再打。")))])))
talk["209_880_inventisland4"] = xml(cx(HELLO, R("HELLO觉得这只亚比拥有着巨大的能量！")),
    cx(HELLO, R("主人，这里太危险了，先离开吧！"), ch(R("可恶啊！太不甘心了！"), action="movie880_1")))
talk["1_880_aftermovie880_1"] = xml(cx(HELLO, R("主人！主人！这是兰丁诶！！"), ch(R("是、是啊！"), action="movie880_2")))
talk["209_880_aftermovie880_2"] = xml(cx(CAPTAIN, R("哼，没想到你竟然能够勉强跟我打成平手！")),
    cx(LANDING, R("我可不会承认跟你打成平手！")),
    cx(CAPTAIN, R("哼，我可没心思跟你在这纠缠！"), ch(R("这、这人不是警探队长！"), action="movie880_3")))
talk["1_880_aftermovie880_3"] = xml(cx(HELLO, R("主人，HELLO觉得这个人一定不简单！"), ch(R("我也是这样想的。"), action="goto881", taskId=880)))
talk["94_881_inventisland4"] = xml(cx(LANDING, R("你！你给我回来！别想从战场上逃走！"), ch(R("对！不能让他就这样跑了！"), nested=[
    cx(LANDING, R("追！不能让他们就这样走了！"), ch(R("没错！"), action="movie881"))])))
talk["94_881_aftermovie881"] = xml(cx(FLORA, R("等等！兰丁！别追了！"), ch(R("这是弗洛拉的声音！"), nested=[
    cx(FLORA, R("在最近的调查中，我发现达斯特人正在大量的制造各种杀伤性极高的武器。")),
    cx(FLORA, R("前段日子，艺术之都的武器设计图一张不剩地全部被达斯特人偷走了！")),
    cx(FLORA, R("我一直直觉地认为，达斯特人一定有秘密的武器制造基地，所以不断地调查这件事情。希望能够阻止达斯特人用武力让宇宙臣服的阴谋！"),
       ch(R("什么？！武器制造基地？！"), nested=[
        cx(FLORA, R("兰丁，追击黑王子的事先放一放，摧毁武器基地才是首要任务！"), ch(R("什么？刚才那个人是黑王子？！"), nested=[
            cx(FLORA, R("没错，黑王子行事严谨诡异，临时撤退一定有诈！")),
            cx(LANDING, R("（认真地想了想）好，就听你的，弗洛拉！"), ch(R("那就这样决定了！"), nested=[
                cx(NEWTON, R("话说回来，最近发明港口的苹果树确实有点奇怪。"), ch(R("是吗？那我们去发明港口看看吧。"), nested=[
                    cx(FRANKLIN, R("那我去发明城看看有没有什么不同寻常的地方。")),
                    cx(ET, R("那我就在发明中心观测一下情况吧。"), ch(R("全靠你们了！"), action="881_showMovie"))]))]))]))]))])))
# The video shows no words after 纽顿 and 弗朗科林 go: the quest is done at once.
talk["1_881_thirdTalk"] = xml(cx(HELLO, "", action="881_showGuide", taskId=881))

# ---------------------------------------------------------------- 893 寻找武器基地
quest(893, "寻找武器基地", [894, 895, 900, 901, 896, 897, 898, 899], 12, [868], 10, "inventisland1")
step_panels(893, [894, 896, 897, 898, 899])
panels["895"] = {"cn": "mmo.taskpanel.task893.Taskpanel895", "fn": "taskpanel/tp893"}
scene_row("inventisland1", 893, [894, 895, 900, 901])
scene_row("inventisland2", 893, [895, 900, 896, 897])
scene_row("inventisland3", 893, [895, 900])
scene_row("inventisland4", 893, [897])
scene_row("inventisland5", 893, [898])
scene_row("maintown2", 893, [899])
# 4399's video 寻找武器基地 (2012, blurred) gives the quest word for word; 纽顿 clicked again before the numbers are measured
# says the panel's text.
talk["211_894_inventisland1"] = xml(cx(NEWTON_GUN, R("你们知道吗，其实我以前也经常在这颗苹果树下发呆的。"), ch(R("这种事情我们怎么会知道……"), nested=[
    cx(NEWTON_GUN, R("但是以前从来都没被苹果砸过。"), ch(R("…………"), nested=[
        cx(NEWTON_GUN, R("由于发明岛处于异空间的边缘位置，所以很少遭受宇宙风暴等各种灾难性因素的袭击。")),
        cx(NEWTON_GUN, R("岛上无论是气候还是地质，一直以来都非常的稳定，可是最近似乎开始有了异变……"), ch(R("什么异变？"), nested=[
            cx(NEWTON_GUN, R("异变就是——苹果树最近开始频繁地掉苹果！"), ch(R("啊？这什么意思？"), nested=[
                cx(NEWTON_GUN, R("啊哈~！考虑到你们对于科学的理解能力有限，我打算演示一个实验，以最简单的方式让你们快速地理解深奥的科学！"),
                   ch(R("好吧……"), action="earthquake"))]))]))]))])))
talk["211_894_afterearthquake"] = xml(cx(HELLO, R("啊，又掉了一个苹果！"), ch(R("这几个数字能说明什么呢？"), nested=[
    cx(NEWTON_GUN, R("发明岛的地质观察史里面有很多年的观察记录，我曾经仔细研读过。")),
    cx(NEWTON_GUN, R("从记录看来，发明岛的地质情况非常稳定，频繁的地震对于发明岛来说是不寻常的异变。"), ch(R("原来如此。"), nested=[
        cx(HELLO, R("HELLO明白了，发明岛很有可能地质有变！")),
        cx(NEWTON_GUN, R("答对了！既然你们天分这么高，不如就奖励你们一个任务吧。"), ch(R("好……吧，我就勉强一下自己吧。"), action="goto895", taskId=894))]))])))
talk["211_895_inventisland1"] = xml(cx(NEWTON_GUN, R("帮我到下面这三个地方去测量一下地震的数值。"), ch(R("哪三个地方？"), action="measure", taskId=895)))
talk["211_900_inventisland1"] = xml(cx(HELLO, P("纽顿希望你能帮他去发明城的几个制定场景中测量数值。"), ch(OK, action="measure")))
talk["211_901_inventisland1"] = xml(cx(NEWTON_GUN, R("根据数值看来，我预料的果然没错！"), ch(R("什么？"), nested=[
    cx(NEWTON_GUN, R("我怀疑发明岛最近建造了地下城！"), ch(R("这可是重大发现！谢谢你，纽顿！"), nested=[
        cx(HELLO, R("主人，我们再去弗朗科林那里看看他有没有什么发现吧！"), ch(R("好的！"), action="gotoinventisland2", taskId=901))]))])))
talk["207_896_inventisland2"] = xml(cx(FRANKLIN, R("哎呀，我又被雷击中了，怎么最近几天老被雷劈啊。"), ch(R("你、你还好吧。"), nested=[
    cx(FRANKLIN, R("我怕是不行了，赶紧帮我叫救护车吧……")),
    cx(HELLO, R("弗朗科林你坚持住！HELLO、HELLO去帮你叫救护车！！"), ch(R("对！对！快叫救护车！"), nested=[
        cx(FRANKLIN, R("我跟你们开玩笑呢，哈哈，我怎么可能这么轻易就被打倒。"), ch(R("可是雷确实劈到你了啊……"), nested=[
            cx(FRANKLIN, R("我穿了一件隐形衣！可以绝缘电，更可以绝缘雷哦！"), ch(R("（松了一口气）没事就好！"), nested=[
                cx(FRANKLIN, R("不过最近这几天落雷频繁，气象观测仪的精准程度大打折扣，各种信号也非常混乱啊！"), ch(R("怎么会有这种事？"), nested=[
                    cx(FRANKLIN, R("凭借着我直觉、经验和理性分析综合看来，发明岛很有可能在某个地方建有类似信号发射塔一样的东西！"),
                       ch(R("可是目前我们并没有看到这种东西存在于发明岛上。"), nested=[
                        cx(FRANKLIN, R("就落雷的方向来看，很有可能在发明中心附近。"),
                           ch(R("好，那我们去发明中心看看吧。"), action="gotoinventisland4", taskId=896))]))]))]))]))]))])))
talk["149_897_inventisland4"] = xml(cx(ET, R("你们来的正好，我刚发现了一件重要的事情！"), ch(R("什么事情？"), action="wave")))
talk["149_897_afterwave"] = xml(cx(ET, R("我的亚比智能探索器告诉我，发明中心的下方，有智能亚比的存在！"), ch(R("真的假的？"), action="gotoweapon")))
talk["1_897_aftergotoweapon"] = xml(cx(HELLO, R("HELLO觉得，发明中心内一定存在着一个秘密通道。"), ch(R("弗洛拉你觉得呢？"), nested=[
    cx(FLORA, R("频繁的地震和雷电……智能亚比……")),
    cx(LANDING, R("地底的震动……信号塔……武器制造基地……"), ch(R("想到了什么吗？"), nested=[
        cx(HELLO, R("喂~！等等我们啊！主人，我们也赶紧跟过去吧！"), ch(R("你不说我也正想这么做呢！"), action="gotoweapon2", taskId=897))]))])))
talk["194_898_inventisland5"] = xml(cx(FLORA, R("怎么会这样……")),
    cx(LANDING, R("居然晚了一步，可恶啊！")),
    cx(HELLO, R("主人，看来达斯特人早我们一步到了武器基地，把武器都转移了……"), ch(R("看来是这样。"), nested=[
        cx(FLORA, R("看来那天黑王子回发明岛一定是为了搬走这些武器！")),
        cx(FLORA, R("兰丁，现在追踪黑王子才是首要任务，达斯特人拿到这么一大批武器，不知会干出什么事情来！")),
        cx(LANDING, R("不会再让他继续威风下去的！"), ch(R("我也要跟你们一起去！"), nested=[
            cx(FLORA, R("#username#，你有你的使命！")),
            cx(FLORA, R("你必须赶紧回奥拉星通知司令官，告诉他达斯特人随时有可能来攻打奥拉星，抢夺奥拉之辉，必须开始全员戒备，准备随时迎接战斗！"),
               ch(R("好！我知道了！"), action="reaport", taskId=898))]))])))
# 麦哲伦's answer of the video; the 发明勋章 he gives is not in the 2013 tables (not given).
talk["9_899_maintown2"] = xml(cx(CHIEF, CHIEF_GREETING, ch("寻找武器基地", nested=[
    cx(CHIEF, R("你带来的消息非常及时、迅速，对于奥拉星有着非常重要的作用。我会即刻发令传达下去，让全员进入备战状态，准备随时迎战！")),
    cx(CHIEF, R("为了表彰你在发明岛的杰出表现，我现在特别授予你“发明勋章”。"), ch(R("谢谢司令官的奖励！"), taskId=899))])))


# ================================================================ 奥拉大战 / 达斯特要塞 (area 12, the revival's: the 2012 奥拉星 story after 发明岛): 911, 922, 928, 938, 948
# 4399's video 突如其来的袭击和突击队任务 gives 突如其来的袭击 and 成为特别行动突击队 word for word; 成为特别行动
# 侦察队 has no video (the uploader left it out), nor have 突如其来的袭击's six calls on 奥拉星 (913, added after the video, which
# goes from 麦哲伦's order straight to 异空间): those lines are the panels' texts and the NPCs' own lines of 2013. Places:
# maintown2 指挥中心, fastclub 极速俱乐部, aolafight1 … aolafight4 达斯特要塞.
AIWEISI2, OBA, REMY, HADE, BARBARA, BRAD, VICK2, ARTHUR = 17, 7, 48, 26, 35, 10, 13, 147
SOLDIER, RECON, RECON2, SPHINX, LIONMAN, XINGYU = 21, 218, 219, 226, 227, 220
GUNNER, TARGETER, SCOUT = 70, 172, 59

# 麦哲伦's greetings of the time (the video): his other default line, and CHIEF_GREETING.
CHIEF_GREETING2 = R("去探索吧！去实现自己的梦想吧！去尽情地挥洒你们的青春与智慧吧！")

# ---------------------------------------------------------------- 911 突如其来的袭击
quest(911, "突如其来的袭击", [912, 913, 914, 915, 916, 917, 918, 919, 920, 921], 11, [893], 12, "maintown2")
step_panels(911, [912, 914, 915, 916, 917, 918, 919, 920, 921])
panels["913"] = {"cn": "mmo.taskpanel.task911.TaskPanel913", "fn": "taskpanel/tp911"}
scene_row("maintown2", 911, [912, 913, 914, 919, 921], [911])
for _sc in ("yabistudy", "helloschool", "starland", "library", "maintown1", "fastclub"):
    scene_row(_sc, 911, [913, 920])
scene_row("aixiscene2", 911, [915])
scene_row("suolide4", 911, [916])
scene_row("feier1", 911, [917])
scene_row("woerte2", 911, [918])
P13 = P("通知亚比研究中心的贝鲁特，HELLO学院的普伦、流星大陆的芭芭拉、图书馆的布拉德、传送核心的维克、极速俱乐部的哈德,升起防护罩，做好战斗准备，到指挥中心集合，共同御敌！")
start["9_911_maintown2"] = xml(cx(CHIEF, CHIEF_GREETING2, ch("突如其来的袭击", action="911_afterStart", starterId=911)))
# After the film of the 黑王子's letter (911_unkown). The video's 麦哲伦 then sends the player to 异空间 at once; the calls
# on 奥拉星 that came between are the panel's, and his order is given when the player is back (914).
_ATTACK912 = [cx(HELLO, R("达斯特军团，太嚣张了！")), cx(CHIEF, R("奥拉星绝不会屈服于武力。")), cx(HELLO, P13, ch(OK, taskId=912))]
talk["9_912_maintown2"] = xml(*_ATTACK912)
talk["9_913_maintown2"] = xml(cx(HELLO, P13))
for _npc, _sc, _act, _line in ((BERUTE, "yabistudy", "913_noticYabistudy", D("亚比的潜力无穷大，只有方法得当，可以引发奇迹。")),
                               (PULUN, "helloschool", "913_noticHelloschool", PULUN_GREETING),
                               (BARBARA, "starland", "913_noticStarland", D("我是消息最灵通的播报员芭芭拉，小奥拉记得多留意我在周刊上的报道哦！")),
                               (BRAD, "library", "913_noticLibrary", D("书是人类进步的——电梯！")),
                               (VICK2, "maintown1", "913_noticMaintown1", D("维克的礼箱已经消失好久了，可能是亚特兰蒂斯的阴谋……")),
                               (HADE, "fastclub", "913_noticFastclub", D("我是属于星际时代的骑士！"))):
    talk[f"{_npc}_913_{_sc}"] = xml(cx(_npc, _line, ch("突如其来的袭击", action=_act)))
# 麦哲伦's order of the video (it names 思伍德's 卡托尔; the quest, then as in the video, goes to 费尔's 希普), before the
# films of the plan (914_zhanshuTalk, 914_zhanshu).
talk["9_914_maintown2"] = xml(cx(CHIEF, CHIEF_GREETING2, ch("突如其来的袭击", nested=[
    cx(CHIEF, R("#username#听令！"), ch(R("在！"), nested=[
        cx(CHIEF, R("为保证开战后对异空间造成的巨大影响，请你前往异空间，通知达斯特要塞附近星球部落首领，做好防范准备。")),
        cx(CHIEF, R(f"请前往通知{O}艾夕区的欧巴爷爷{C}，{O}索里德的猫王艾维斯{C}，{O}思伍德的酋长卡托尔{C} ，{O}沃尔特的商人雷米{C}。"),
           ch(R("我现在就去"), action="914_zhanshu"))]))])))
talk["9_914_talkAgain"] = xml(cx(HELLO, P("通知艾夕区的欧巴爷爷关于达斯特入侵的事。"), ch(OK, action="914_jumpAixi", taskId=914)))
# 艾夕区: the film of the 黑达战士 robbing 欧巴 starts as he is reached (no words before it in the video).
talk["7_915_aixiscene2"] = xml(cx(HELLO, "", action="915_showMovie"))


def _aixi915():
    return [cx(HELLO, R("这帮达斯特部队，仗着有黑王子在就胡作非为！")),
            cx(SOLDIER, R("你们是谁？敢管老子的闲事？活得不耐烦了？"), ch(R("要让你知道尊敬长辈。"), action="915_fight"), ch(R("闲事少管点好了。")))]


talk["7_915_aixiTalk"] = xml(*_aixi915())
talk["7_915_fightLose"] = xml(*_aixi915())
talk["7_915_fightWin"] = xml(cx(SOLDIER, R("得罪达斯特军团，有你们好受的！"), ch(R("奥拉星一定会胜利！"), action="915_enemyRun")))
talk["7_915_afterWin"] = xml(cx(OBA, R("谢谢你！#username#！")),
    cx(OBA, R("我知道了，我会通知艾夕区居民的。"), ch(R("我要去通知索里德的猫王艾维斯了。再见！"), action="915_jumpSuolide1", taskId=915)))
talk["17_916_suolide4"] = xml(cx(AIWEISI2, R("如果达斯特人敢进犯索里德，我一定会率领索里德人民如当年英雄般打得他们落花流水！")),
    cx(HELLO, R("你们能够在英雄的指引下打败法老王，也一定能抵御达斯特人的入侵。"),
       ch(R("时间紧急！我要去通知费尔区的希普村长了。"), action="916_jumpFeier1", taskId=916)))
talk["67_917_feier1"] = xml(cx(XIPU, R("哼！什么达斯特人，我才不怕咧！")),
    cx(XIPU, R("他们要是赶来，都打得他们满头包！")),
    cx(HELLO, R("希普老爷爷真厉害！")),
    cx(XIPU, R("有什么需要帮忙的尽管开口！我老头子希普能帮上忙的，义不容辞！"), ch(R("老爷爷还是要小心，保护好费尔的居民。"), nested=[
        cx(XIPU, R("放心，包在我身上好了！"), ch(R("老爷爷小心，我去通知沃尔特的居民。"), action="917_jumpWoerte2", taskId=917))])))


def _scout918():
    return cx(SCOUT, R("我们达斯特军团马上就要攻占奥拉星，统治异空间了，快把钱交出来，也许还能保住一条小命。"),
              ch(R("你还是为自己多想想吧！"), action="918_fight"), ch(R("雷米，交钱吧，我帮不了你了。")))


talk["48_918_woerte2"] = xml(cx(REMY, R("只有不要钱的东西，没有不好吃的东西！"), ch("突如其来的袭击", nested=[
    cx(REMY, R("#username#，你来啦！快帮帮我吧！达斯特人敲诈我啊！")),
    cx(SCOUT, R("你，少管闲事，今天我就是要敲诈它了。")), _scout918()])))
talk["48_918_fightLose"] = xml(_scout918())
talk["48_918_fightWin"] = xml(cx(SCOUT, R("敢跟达斯特军团作对，你等着瞧！"), ch(R("我会登上达斯特要塞，把你们打回老巢。"), nested=[
    cx(REMY, R("太谢谢你了，#username#，虽然我平常是个小气的商人，但是我决定从我的私房钱中拿出一点送给你当做报酬。"),
       ch(R("……记得要通知好沃尔特的居民。"), nested=[
        cx(HELLO, R("主人，司令官下达的任务已经完成，我们要到指挥中心向司令官报告。"),
           ch(R("我们回指挥中心报告！"), action="918_jumpMainTown2", taskId=918))]))])))
talk["9_919_maintown2"] = xml(cx(CHIEF, CHIEF_GREETING2, ch("突如其来的袭击", nested=[
    cx(CHIEF, R("#username#，干得好！为了奥拉星的未来与荣耀，我们一定要赢得这场战争。"), ch(R("司令官！请派我到前线去吧！"), nested=[
        cx(CHIEF, R("达斯特要塞外围升起了强力的防护罩，我们的科学家在努力寻求突破办法！"), ch(R("我能帮上忙吗？"), nested=[
            cx(CHIEF, R("奥拉光年号是奥拉星最具威力的巨炮，是我们突破达斯特外围防护罩的关键。")),
            cx(CHIEF, R("#username#，你现在就前往极速俱乐部，协助相关人员完成奥拉光年号的准备工作！"), ch(R("是！"), action="919_busy"))]))]))])))
talk["9_919_busy"] = xml(cx(HELLO, P("前往极速俱乐部，协助相关人员，使得巨炮按时完工。"), ch(OK, taskId=919)))


def _gun920():
    return cx(HADE, R("奥拉光年号炮身的调试工作就交给你了。你有信心完成吗？"), ch(R("交给我吧！"), action="920_testGun"))


def _target920():
    return cx(GUNNER, R("太好了。终于有人帮我进行大炮的瞄准调试了，大家都忙得不可开交，千万不能耽误反击的进度啊！"),
              ch(R("让我们一起努力吧！"), action="920_testTarget"))


def _min920():
    return cx(TARGETER, R("我相信，正确的坐标偏差应该在1千亿光年分之一左右。"), ch(R("我已经做好了充分准备，我们开始吧！"), action="920_tastMinTarget"))


talk["26_920_fastclub"] = xml(cx(HADE, R("哦？协助我们完成奥拉光年号？太好啦！这下巨炮有望准时完工了！")), _gun920())
talk["26_920_checkGunLose"] = xml(_gun920())
talk["26_920_checkGunSucceed"] = xml(cx(HADE, R("好的开始是成功的一半！"), ch(R("我会继续努力！"), action="920_jumpNext1")))
talk["70_920_nextTalk1"] = xml(cx(GUNNER, R("啊！我还是喜欢爆炸啊！这么精密的瞄准工作果然不适合我！")), _target920())
talk["70_920_checkTargetLose"] = xml(_target920())
talk["70_920_checkTargetSucceed"] = xml(cx(GUNNER, R("有两下子，不仅拥有爆炸的思维，而且同时兼具精细的行动！"), ch(R("承蒙夸奖啦！"), action="920_nextTalk2")))
talk["172_920_nextTalk2"] = xml(cx(TARGETER, R("马上就要进入模拟攻击达斯特要塞阶段了。")),
    cx(TARGETER, R("精细的微调与瞄准是能够成功摧毁达斯特军团的关键。")),
    cx(TARGETER, R("在异空间中，小小的偏离很可能导致这场战争的失败。")),
    cx(TARGETER, R("你可以利用我设置的这套模拟瞄准系统进行实战微调。")), _min920())
talk["172_920_checkMinTargetLose"] = xml(_min920())
talk["172_920_checkMinTargetSucceed"] = xml(cx(TARGETER, R("好样的！不愧为奥拉勇士，你一定担负起保卫奥拉星的重任！"),
                                               ch(R("太好了！我这就去向司令官汇报！"), taskId=920)))
talk["9_921_maintown2"] = xml(cx(CHIEF, CHIEF_GREETING, ch("突如其来的袭击", nested=[
    cx(CHIEF, R("巨炮工作进行得如何？"), ch(R("所有准备工作就绪，巨炮随时可以发射。"), nested=[
        cx(CHIEF, R("现在召开奥拉星誓师大会。"), ch(R("我们一定会打败达斯特！"), action="921_meeting"))]))])))
talk["9_921_complete"] = xml(cx(CHIEF, R("谢谢你们的援助，战斗刚刚开始，希望大家同心协力，共御强敌！")),
    cx(CHIEF, R("现在，成立奥拉星特别行动突击队，奥拉星特别行动侦察队。")),
    cx(CHIEF, R("请奥拉星全体人员各就各位，准备出击！"), ch(R("遵命！"), taskId=921)))

# ---------------------------------------------------------------- 922 成为特别行动突击队 / 928 成为特别行动侦察队 (task934's mission panel)
quest(922, "成为特别行动突击队", [923, 924, 925, 926, 927], 11, [911], 12, "maintown2")
step_panels(922, [923, 924, 925, 926, 927])
quest(928, "成为特别行动侦察队", [929, 930, 931, 932], 11, [911], 12, "maintown2")
step_panels(928, [929, 930, 931, 932])
te.append({"scene": "maintown2", "file": "taskext/task934", "cls": "mmo.task934.Task934Service", "taskIds": [], "starterIds": [922, 928]})
scene_row("maintown2", 922, [923, 927])
scene_row("aolafight1", 922, [924, 925])
scene_row("aolafight2", 922, [926])
scene_row("maintown2", 928, [929, 932])
scene_row("aolafight1", 928, [930])
scene_row("aolafight2", 928, [931])
start["9_922_maintown2"] = xml(cx(CHIEF, CHIEF_GREETING, ch("成为特别行动突击队", action="934_showselection")))
start["9_928_maintown2"] = xml(cx(CHIEF, CHIEF_GREETING, ch("成为特别行动侦察队", action="934_showselection")))
talk["9_923_maintown2"] = xml(cx(CHIEF, CHIEF_GREETING, ch("成为特别行动突击队", action="showMap")))
talk["9_923_aftershowmap"] = xml(cx(CHIEF, R("这是宇宙职业联盟为奥拉星突击队队员制造的专属贝尔风，请戴上它代表奥拉星出战。"), ch(R("遵命！"), nested=[
    cx(HELLO, R("主人，根据作战地图指示，我们需要消灭地图上的侦察机。然后与特别行动侦察队汇合。"),
       ch(R("我们这就去消灭达斯特前沿部队！"), action="showMovie", taskId=923))])))
# The four 侦察机: the scouts' alarm (not seen at the fourth), HELLO's call to fight; a lost fight brings them back. In the
# video the third win already says the outer fight is won (its button closes); the fourth's opens the way on.
_ENEMY924 = {
    1: [cx(SOLDIER, R("发现敌情！请一号侦察机注意！发现敌情！请一号侦察机注意！")),
        cx(HELLO, R("主人！快打败他们，为侦查部队争取突破时间。"), ch(R("迅速消灭他们！"), action="gotofight"))],
    2: [cx(SCOUT, R("发现敌情！请二号侦察机注意！发现敌情！请二号侦察机注意！")),
        cx(HELLO, R("主人！我们已经攻入二号侦察机，请迅速歼灭敌人。"), ch(R("看我的厉害！"), action="gotofight"))],
    3: [cx(SCOUT, R("发现敌情！请三号侦察机注意！发现敌情！请三号侦察机注意！")),
        cx(HELLO, R("主人！我们已经攻入三号侦察机，胜利就在眼前啦！"), ch(R("我们冲锋吧！"), action="gotofight"))],
    4: [cx(HELLO, R("主人！我们已经攻入四号侦察机，胜利就在眼前啦！"), ch(R("让我们继续努力，消灭敌人！"), action="gotofight"))],
}
for _n, _c in _ENEMY924.items():
    talk[f"21_924_enemy{_n}"] = xml(*_c)
    talk[f"1_924_enemy{_n}failure"] = xml(*_c)
talk["1_924_enemy1win"] = xml(cx(HELLO, R("侦察机一处的黑达战士已经被消灭，我们继续前进吧！"), ch(R("争分夺秒，夺取胜利！"))))
talk["1_924_enemy2win"] = xml(cx(HELLO, R("侦察机二处的黑达战士已经被消灭，我们继续前进吧！"), ch(R("让我们一鼓作气，消灭敌人！"))))
_WON924 = R("我们已经取得了要塞外围突击战的胜利，现在我们就去与特别行动侦察队汇合！")
talk["1_924_enemy3win"] = xml(cx(HELLO, _WON924, ch(R("我们向达斯特要塞一层前进。"))))
talk["1_924_enemy4win"] = xml(cx(HELLO, _WON924, ch(R("我们向达斯特要塞一层前进。"), action="924showmovie", taskId=924)))
talk["1_925_aolafight1"] = xml(cx(HELLO, P("通过外围，进入达斯特要塞一层。"), ch(OK)))
talk["219_926_aolafight2"] = xml(cx(RECON2, R("看来你们已经突击成功，请帮助我们抵挡来犯的黑达战士。"), ch(R("交给我们突击部队吧！"), action="926_showMovie")))
talk["219_926_timeend"] = xml(cx(HELLO, P("突击任务完成，到指挥中心向司令官报告！"), ch(OK, action="926showmovie1", taskId=926)))
# 麦哲伦's answer is under the uploader's caption in the video (not given).
talk["9_927_maintown2"] = xml(cx(CHIEF, CHIEF_GREETING, ch("成为特别行动突击队", taskId=927)))
talk["9_929_maintown2"] = xml(cx(CHIEF, CHIEF_GREETING, ch("成为特别行动侦察队", action="929_showplan")))
talk["9_929_afterplan"] = xml(cx(HELLO, P("根据作战指挥图指示，避开哨岗，打开大门，进入达斯特要塞一层。"), ch(OK, action="929_loadscene")))
talk["218_931_aolafight2"] = xml(cx(RECON, D("我们要突破达斯特要塞的防御，粉碎达斯特人的进攻，为奥拉星的和平与荣誉而战。"),
                                    ch("成为特别行动侦察队", action="931_missionstart")))
talk["218_931_aftermission"] = xml(cx(HELLO, P("返回指挥中心，将收集到的数据交给司令官麦哲伦。"), ch(OK, action="931_goaway")))
talk["9_932_maintown2"] = xml(cx(CHIEF, CHIEF_GREETING, ch("成为特别行动侦察队", taskId=932)))

# ---------------------------------------------------------------- 938 奥拉星反击战
quest(938, "奥拉星反击战", [939, 940, 941, 942, 943, 944, 945, 947, 946], 12, [922, 928], 12, "maintown2")
step_panels(938, [939, 940, 941, 942, 943, 945, 946])
scene_row("maintown2", 938, [939])
scene_row("bluesquare", 938, [940, 946])
scene_row("aolafight2", 938, [941, 942])
scene_row("aolafight3", 938, [943, 944, 945, 947])
# 4399's video 奥拉星反击战 (video_30196, 14 January 2012) from the 水下要塞 on; 939–941 have none: panel texts.
talk["9_939_maintown2"] = xml(cx(CHIEF, CHIEF_GREETING, ch("奥拉星反击战", action="movie939")))
talk["9_939_aftermovie939"] = xml(cx(HELLO, P("哈德与星语一起前往蓝宝石要塞，听候异空间指挥官亚瑟发布命令！"), ch(OK, taskId=939)))
talk["147_940_bluesquare"] = xml(cx(ARTHUR, ARTHUR_GREETING, ch("奥拉星反击战", action="movie940")))
talk["1_940_aftermovie940"] = xml(cx(HELLO, P("有了红外线扫描仪，再也没有什么可以阻挡我们了！"), ch(OK, taskId=940)))
talk["1_941_afterShowPath"] = xml(cx(HELLO, P("突破达斯特水下要塞！前进吧！"), ch(OK, taskId=941)))
_haluda942 = cx(HALUDA, R("来尝尝我的厉害吧！我一定要在水下世界把你打得落花流水。"),
                ch(R("恐怕后悔的会是你！"), action="loadGame"), ch(R("不要太嚣张，待会再来收拾你！")))
talk["8_942_aolafight2"] = xml(_haluda942)
talk["8_942_aftermovie942"] = xml(_haluda942)
talk["118_943_aolafight3"] = xml(cx(HALUDA, R("你怎么又追上来了！黑达战士，保护我！")),
                                 cx(FLYER, R("是，哈鲁达大人！"), action="movie943"))
talk["8_943_aftermovie943"] = xml(cx(HALUDA, R("黑达战士，拿出你们的绝招吧！"), ch(R("这……难道是幻影？"), taskId=943)))
talk["8_944_aolafight3"] = xml(cx(HALUDA, R("黑达战士，拿出你们的绝招吧！")))
talk["8_945_aolafight3"] = xml(cx(HELLO, R("哈鲁达这个胆小鬼缩在监视室里不肯出来。主人，快用光能脉冲攻击他！"), ch(R("看我的！"))))
talk["8_945_aftershoot"] = xml(cx(HALUDA, R("你们这帮没有用的家伙！我身上的衣服都快烧起来了！"),
                                  ch(R("都说强将手下无弱兵，果然有道理。"), action="goto947", taskId=945)))
_haluda947 = cx(HALUDA, R("你……你们……汝等这些单细胞草履虫低等生物！"),
                ch(R("语文没学好，让我教教你！"), action="fightHaLuDa"), ch(R("懒得理你。")))
talk["8_947_aolafight3"] = xml(cx(HALUDA, R("人说土别三日，当刮目相看！我哈鲁达大人今天可是大大的不同！"),
                                  ch(R("是“士”，不是“土”。唉……"), nested=[_haluda947])))
talk["8_947_failed"] = xml(_haluda947)
talk["1_947_aftermovie947"] = xml(cx(HELLO, R("咦？哈鲁达好像掉了什么东西在地上……")),
                                  cx(HELLO, R("这……这是可以打开电梯的通行卡啊！"),
                                     ch(R("任务目标达成，到蓝宝石要塞向指挥官亚瑟汇报！"), action="endmovie947", taskId=947)))
talk["147_946_bluesquare"] = xml(cx(ARTHUR, ARTHUR_GREETING, ch("奥拉星反击战", nested=[
    cx(ARTHUR, R("#username#，干得好！你出色的表现对战斗的顺利开展起了重要作用。")),
    cx(ARTHUR, R("目前达斯特要塞仍然十分危险，不可轻入，请随时待命，等待我的进一步指示。"), ch(R("遵命！"), taskId=946))])))

# ---------------------------------------------------------------- 948 潜入达斯特要塞
quest(948, "潜入达斯特要塞", [949, 950, 951, 952, 953, 954, 955, 956, 957, 958, 959], 12, [938], 12, "bluesquare")
step_panels(948, [949, 950, 951, 952, 953, 954, 955, 956, 957, 958, 959])
scene_row("bluesquare", 948, [949, 950, 951])
scene_row("aolafight1", 948, [952])
scene_row("aolafight4", 948, [952, 953, 954, 955, 956, 957, 958, 959])
# 4399's video 潜入达斯特要塞，再遇菲莉 (video_31298) from 可帕斯基地 on; 949–951 have none: panel texts.
talk["147_949_bluesquare"] = xml(cx(ARTHUR, ARTHUR_GREETING, ch("潜入达斯特要塞", nested=[
    cx(HELLO, P("一段时间过去了，不知道达斯特要塞通行卡修复完成了吗？"), ch(OK, taskId=949))])))
talk["147_951_bluesquare"] = xml(cx(ARTHUR, ARTHUR_GREETING, ch("潜入达斯特要塞", nested=[
    cx(HELLO, P("快用电梯进入达斯特要塞执行任务吧！"), ch(OK, taskId=951))])))
talk["147_952_aolafight4"] = xml(cx(HELLO, R("好诡异的地方啊！HELLO有预感，这里一定藏有不可告人的秘密！")),
                                 cx(HELLO, R("主人，千万不可以放过任何一个线索。"), ch(R("没错，任何蛛丝马迹都不能放过！"), taskId=952)))
talk["226_953_aolafight4"] = xml(cx(SPHINX, R("是谁在打扰我！")),
                                 cx(HELLO, R("哇，好可怕！")),
                                 cx(SPHINX, R("你这个小不点没有资格和我说话！"), ch(R("对不起……"), nested=[
                                     cx(SPHINX, R("如果你能解开我的咒语，我就接受你的道歉。不然，就等着接受来自远古的怒火吧！"),
                                        ch(R("你说吧，我一定能解开的。"), action="953_movieOfShowWord"))])))
talk["226_953_talkAfterMovie"] = xml(cx(HELLO, P("永恒的温暖，到底是在暗示什么东西呢？"), ch(OK, taskId=953)))
talk["226_954_aolafight4"] = xml(cx(HELLO, P("永恒的温暖，到底是在暗示什么东西呢？")))
talk["19_954_TalkAfterAlter"] = xml(cx(HELLO, R("太好了，咒语被解掉了！")),
                                    cx(KAPS, R("小鬼，不要太得意忘形了！"), ch(R("这个声音！？难道是……"), action="954_npcAppear")))
_kaps955 = cx(KAPS, R("想通过这里？先接受我的怒火吧！"), ch(R("谁怕谁啊！"), action="955_fight"), ch(R("我先准备一下。")))
talk["19_955_aolafight4"] = xml(_kaps955)
talk["19_955_loseInFight"] = xml(_kaps955)
talk["19_955_winInFight"] = xml(cx(HELLO, R("再来几次都一样是要失败的。"), ch(R("真是不堪一击。"), nested=[
    cx(HELLO, R("主人，我们继续寻找线索吧，或许狮身人面像会知道些什么。"), ch(R("也许从狮身人面像那里能问到线索。"), taskId=955))])))
talk["226_956_aolafight4"] = xml(cx(SPHINX, R("嗯，你想知道继续前进的方法？"), ch(R("是啊，请问你能告诉我吗？"), nested=[
    cx(SPHINX, R("可是，我现在根本没有精神思考你的问题啊。"), ch(R("发生什么事了？"), nested=[
        cx(SPHINX, R("都怪我隔壁那个家伙，整天神经兮兮地嘀嘀咕咕。我都已经好几百年没好好睡过一觉了。")),
        cx(HELLO, R("HELLO深深地同情你！")),
        cx(SPHINX, R("小鬼，如果你能帮我解决这个问题，我就告诉你离开这里的办法吧。"), ch(R("没问题，交给我吧！"), taskId=956))]))])))
talk["227_957_aolafight4"] = xml(cx(LIONMAN, R("唉，好烦呀！"), ch(R("请问……"), nested=[
    cx(LIONMAN, R("谁能告诉我，生命到底是什么？我的生存意义又是什么？"), ch(R("好……好深奥的问题啊！"), nested=[
        cx(HELLO, R("他真的只是一座雕像而不是一位哲学家吗？"), ch(R("打扰了，请问你在思考着什么吗？"), nested=[
            cx(LIONMAN, R("……")),
            cx(HELLO, R("你有听见我们的话吗？！")),
            cx(LIONMAN, R("啊！不好意思，我一直在思考着一个深奥的问题。"), ch(R("深奥的问题？"), nested=[
                cx(LIONMAN, R("我忘记自己叫什么名字了。")),
                cx(HELLO, R("……"), ch(R("就让我来帮你找回名字吧。"), action="957_nextTalk", taskId=957))]))]))]))])))
talk["227_958_aolafight4"] = xml(cx(HELLO, P("查找史书上的线索吧。"), ch(OK, action="958_alter")))
talk["227_958_talkAfterAlter"] = xml(cx(HELLO, R("HELLO和主人成功地找到了你的名字哦！"), ch(R("没错！你的名字叫做萨赫麦特！"), nested=[
    cx(LIONMAN, R("我不再迷茫了，谢谢你，奥拉小勇士！"), ch(R("区区小事，何足挂齿！哈哈哈！"), nested=[
        cx(HELLO, R("主人，我们快将这个好消息告诉狮身人面像吧！"), ch(R("没错！它一定会很高兴的！"), taskId=958))]))])))
talk["226_959_aolafight4"] = xml(cx(SPHINX, R("萨赫麦特找回名字，我终于可以安心地睡上一觉了。")),
                                 cx(SPHINX, R("是兑现诺言的时候了，#username#，将我和萨赫麦特移开，秘道之门将会为你开启！"),
                                    ch(R("明白！"), action="959_alter")))
talk["226_959_talkAfterAlter"] = xml(cx(HELLO, R("主人，我们继续前进吧！"), ch(R("进入下一个地方咯！"), taskId=959)))

# ---------------------------------------------------------------- 961 再遇菲莉 / 967 拯救机械八爪鱼 / 973 扑朔迷离的地图 / 977 奥拉大决战
# The rest of 达斯特要塞 (aolafight5 菲莉基地 … aolafight10 要塞核心): scripts taskext/task961, 967, 973, 977 (and 987, 989,
# whose services are mmo.task977's), their names and steps the task panels' (tp961 … tp977). Words: 4399's videos
# 潜入达斯特要塞，再遇菲莉 (video_31298) from 菲莉基地 on, 拯救机械八爪鱼，扑朔迷离的地图 and 奥拉大决战 (video_31906).
# 菲莉's lines in her 衣帽间 and the 梳妆镜's first are under the videos' subtitles: the panel's words stand for them.
MIRROR, OCTO, GULIDE2, ARTHUR2, BLACK_PRINCE, MYSTERY, SHENWU, KNIGHT, YELU, XIAONAN = 232, 229, 231, 240, 210, 236, 127, 235, 238, 43
quest(961, "再遇菲莉", [962, 963, 964, 965, 966], 12, [948], 12, "aolafight5")
step_panels(961, [962, 964, 965])
scene_row("aolafight5", 961, [962, 963, 964, 965, 966])
talk["1_962_aolafight5"] = xml(cx(HELLO, R("主人，我们被激光屏风挡着过不去，怎么办？"), ch(R("看来，我要想办法破解掉这个激光屏风才行。"))))
# 963 (菲莉 after her film) and 964 (her fight) would say the same lost words twice: 963's talk starts the fight.
talk["66_963_aolafight5"] = xml(cx(HELLO, P("想要继续前进，就将菲莉打倒吧！"), ch(OK, action="starfight", taskId=963),
                                   ch(R("我待会再来收拾你们。"), taskId=963)))
_feili964 = cx(HELLO, P("想要继续前进，就将菲莉打倒吧！"), ch(OK, action="starfight"), ch(R("我待会再来收拾你们。")))
talk["66_964_aolafight5"] = xml(_feili964)
talk["66_964_afterfailure"] = xml(_feili964)
talk["66_964_aftersucess"] = xml(cx(FEILI, R("看上去弱不禁风，没想到还挺能打！"), ch(R("现在你没话说了吧！"), nested=[
    cx(FEILI, R("这里全是我精心设计的机关，就凭你，一辈子也别想找到通过的方法。"), ch(R("什么？！还有机关？！"), action="feilileave"))])))
talk["1_964_afterfeilileave"] = xml(cx(HELLO, R("糟了，HELLO还真的找不到出口在哪里……"), ch(R("不可能，我们再找找。"), taskId=964)))
talk["232_965_aolafight5"] = xml(cx(MIRROR, R("我是世界上最神奇的镜子！只要你能回答出我的问题，我就能实现你的愿望。"),
                                    ch(R("好，我来试试。"), action="stickproblem")))
talk["232_966_aolafight5"] = xml(cx(MIRROR, R("果然聪明，那就让我来实现你的愿望吧！噼哩啪啦哞！"),
                                    ch(R("哇，通道出现了！"), action="showroad", taskId=966)))

quest(967, "拯救机械八爪鱼", [968, 969, 970, 971, 972], 12, [961], 12, "aolafight6")
step_panels(967, [968, 969, 970, 971, 972])
scene_row("aolafight6", 967, [968, 969, 970, 971, 972])
talk["1_968_helloTalk"] = xml(cx(HELLO, R("主人小心！千万不可以被这些电击碰到了！"), ch(R("看我的厉害！"))))
talk["229_969_aolafight6"] = xml(cx(HELLO, R("咦，机械八爪鱼为什么会被关在这里？")),
                                 cx(OCTO, R("救救我……"), ch(R("你不是古力德的手下吗？怎么会被关起来？"), nested=[
                                     cx(OCTO, R("古力德大人最近为了研制新型武器耗费大量资金，资金已经开始出现短缺……")),
                                     cx(OCTO, R("听说最近沃尔特黑市交易稀缺机械八爪鱼，古力德大人说，他要将我卖给黑市商人赚大钱……说是要回本……"),
                                        ch(R("古力德实在是太可恶了！我要好好地教训他！"), nested=[
                                            cx(OCTO, R("只有解开宝箱的机关，才能找到他。"), ch(R("我一定可以救你出来！"), taskId=969))]))])))
talk["1_970_helloTalk"] = xml(cx(HELLO, R("看来要找到另外一半的机关锁才行。"), ch(R("哇……另外一半会在哪呢？"))))
_gulide971 = cx(GULIDE2, R("你们这些讨厌的小东西，我要让你们做1000个月的免费劳工！"), ch(R("做梦！"), action="971_fight"), ch(R("让我再考虑一下。")))
talk["231_971_aolafight6"] = xml(_gulide971)
talk["231_971_fightFail"] = xml(_gulide971)
talk["231_971_fightWin"] = xml(cx(HELLO, R("古力德，快把机械八爪鱼放了！不然我绝不饶你！"), action="971_showMovie"))
talk["229_972_fishTalk"] = xml(cx(OCTO, R("谢谢你们。我想，我该回到古力德大人身边了……"), ch(R("等等！"), nested=[
    cx(OCTO, R("怎么了？")),
    cx(OCTO, R("你现在回去的话，古力德一定不会放过你的。"), ch(R("对啊，离开达斯特人吧！"), nested=[
        cx(OCTO, R("可是……我一直都在达斯特……"), ch(R("你是一只善良的八爪鱼，达斯特军团到处作恶，你为什么还要帮他们呢？"), nested=[
            cx(OCTO, R("我……"), ch(R("不如，成为我们的新伙伴吧！"), nested=[
                cx(HELLO, R("加入奥拉星吧，我们一定可以快乐地生活在一起的。")),
                cx(OCTO, R("谢谢你们。可是……可是……"), ch(R("哎，我懂的！你自己决定吧！"), nested=[
                    cx(OCTO, R("我会记住的。这是我无意中获得达斯特要塞的地图，就送给你们吧。"), action="972_showMovie")]))]))]))]))])))

quest(973, "扑朔迷离的地图", [974, 975, 976], 12, [967], 12, "aolafight7")
step_panels(973, [974, 975, 976])
scene_row("aolafight7", 973, [974, 975, 976])
scene_row("aolafight3", 973, [976])
scene_row("bluesquare", 973, [976])
talk["1_974_aolafight7"] = xml(cx(HELLO, R("根据派利的地图，这里应该有通往要塞第三层的入口。"),
    ch(R("这个柜子散发着诡异的气息，可是又无法让人抓住那诡异的感觉。"), nested=[
        cx(HELLO, R("主人，你再耐心找找看，说不定柜子里面有线索。"), ch(R("翻柜子是个好办法！"), action="974_findMenuList"))])))
talk["1_974_afterFindMenu"] = xml(cx(HELLO, R("主人，找到了一张奇怪的图纸！"), ch(R("打开看看！"), nested=[
    cx(HELLO, R("哇，主人，我们发达了！这是达斯特要塞的机关图纸！"), ch(R("人品大爆发了。"), nested=[
        cx(HELLO, R("原来，通道就在柜子的后面！不如我们把柜子移开吧！"), ch(R("这个建议很不错！"), action="974_mysticDoor", taskId=974))]))])))
talk["46_975_afterMysticDoor"] = xml(cx(DOCTER, R("你们这群家伙！在别人的地盘还这么不老实！"),
                                        ch(R("本来想静悄悄地通过的，看来还是免不了一场恶战啊！"), taskId=975)))
_docter976 = cx(DOCTER, R("你这个不知好歹的小孩，快把东西交出来！"), ch(R("让你见识我的实力吧！"), action="976_fightDuoTe"), ch(R("先让我准备一下。")))
talk["46_976_aolafight7"] = xml(_docter976)
talk["46_976_loseInFightDuoTe"] = xml(_docter976)
talk["46_976_winInFightDuoTe"] = xml(cx(DOCTER, R("以后不会放过你的！"), ch(R("彼此彼此！"), action="976_duoTeRunAway")))
talk["1_976_afterFightDuoTe"] = xml(cx(HELLO, R("主人，你实在是太厉害了。我们快进去吧！"), ch(R("好！"))))
talk["1_976_afterGotoAnotherScene"] = xml(cx(HELLO, R("不是应该到第三层的吗，为什么会回到这里？"),
                                             ch(R("我也不知道，先回到蓝宝石要塞向指挥官亚瑟汇报吧。"))))
talk["147_976_bluesquare"] = xml(cx(ARTHUR, ARTHUR_GREETING, ch(R("扑朔迷离的地图"), nested=[
    cx(ARTHUR, R("我明白了。达斯特要塞果然没有我们想象得这么简单。")),
    cx(ARTHUR, R("#username#，你这次汇报的情报非常重要。请随时待命，等待我的进一步指示。"), ch(R("是，总指挥！"), taskId=976))])))

# 977: 亚瑟 at the 蓝宝石要塞 (978, 987: the 作战会议's film, taskext/task987), the elevator's third floor to the 要塞迷宫
# (988, 989: taskext/task989; five right exits, 菲莉 as 芭芭拉, 贝鲁特, 维克 and 小南 after the first four: ScenePatches),
# the 要塞核心 (990–993: taskext/task977), 亚瑟 at the 奥拉大战遗址 (994) and 麦哲伦 (995). The 奥拉勋章 麦哲伦 gives
# is not in the 2013 tables.
quest(977, "奥拉大决战", [978, 987, 988, 989, 990, 991, 992, 993, 994, 995], 12, [973], 12, "bluesquare")
step_panels(977, [978, 988, 989, 990, 991, 992, 993, 994, 995])
te.append({"scene": "bluesquare", "file": "taskext/task987", "cls": "mmo.task977.Task987Service", "taskIds": [978, 987], "starterIds": []})
for _sc in ("aolafight8", "aolafight9"):
    te.append({"scene": _sc, "file": "taskext/task989", "cls": "mmo.task977.Task989Service", "taskIds": [988, 989], "starterIds": []})
scene_row("aolafight10", 977, [989, 990, 991, 992, 993])
scene_row("aolafight1", 977, [994])
scene_row("maintown2", 977, [995])
talk["147_978_bluesquare"] = xml(cx(ARTHUR, ARTHUR_GREETING, ch(R("奥拉大决战"), nested=[
    cx(ARTHUR, R("作战会议正在进行，请随时待命，等待我的进一步指示。"), ch(R("是，总指挥。"), taskId=978))])))
talk["147_987_bluesquare"] = xml(cx(ARTHUR, ARTHUR_GREETING, ch(R("奥拉大决战"), action="movie987")))
talk["147_987_afterMovie987"] = xml(cx(ARTHUR, R("狡猾的达斯特人！"), ch(R("总指挥，请派我前往达斯特要塞吧！"), nested=[
    cx(ARTHUR, R("好！#username#，这项任务就交给你了！")),
    cx(ARTHUR, R("请务必将受困的蓝宝骑士平安救出，一举击退达斯特军团！"), ch(R("遵命！"), taskId=987))])))
_yelu = cx(YELU, R("记住！要走标有顺时针数码字符圈的出口。"), ch(R("谢谢你！")))
for _k in ("YeluTalk", "YeluTalk2", "LanbaoTalk2"):
    talk[f"238_989_{_k}"] = xml(_yelu)
talk["35_989_BaBaLaTalk"] = xml(cx(BARBARA, R("小奥拉，你成功地通过了一层哦！")),
                                cx(BARBARA, R("不过，这里很危险，你还是快点离开吧，我一定会帮你保守秘密的！"),
                                   ch(R("听你的，我现在就离开！"), action="leave"),
                                   ch(R("胡说，芭芭拉怎么可能会保守秘密，你一定是假的！"), action="BaBalaMovie")))
talk["11_989_BeiluteTalk"] = xml(cx(BERUTE, R("智慧的闪光告诉我，只有马上离开这里，才是明智的选择。"),
                                    ch(R("听智者的话总是没有错的。"), action="leave"),
                                    ch(R("少来这一套，菲莉，我早就看穿你了！"), action="BeiluteMovie")))
talk["13_989_WeikeTalk"] = xml(cx(VICK2, R("恭喜你又成功破解了一层迷宫。")),
                               cx(VICK2, R("糟糕，达斯特军团攻来了！我掩护你，快撤！"),
                                  ch(R("好，你要多加小心！"), action="leave"),
                                  ch(R("菲莉，你不要小看我的勇气！"), action="WeikeMovie")))
talk["43_989_XiaoNanTalk"] = xml(cx(XIAONAN, R("#username#做得好，真不愧是奥拉小勇士。")),
                                 cx(XIAONAN, R("你已经尽力了，接下来的事情就交给其他蓝宝骑士吧。"),
                                    ch(R("嗯，我要回去好好休息。"), action="leave"),
                                    ch(R("菲莉，你根本就模仿不出小南姐姐的温柔！"), action="XiaonanMovie")))
talk["1_990_afterMovie990_1"] = xml(cx(HELLO, R("主人，他们似乎势均力敌啊！"),
                                       ch(R("别松懈！后面的那个黑影都还没有动手呢！"), action="movie990_2")))
talk["240_990_afterMovie990_2"] = xml(cx(ARTHUR2, R("拉贝尔的位置，就交给我吧！"), ch(R("总指挥！"), nested=[
    cx(ARTHUR2, R("为了守护奥拉星，我以蓝宝骑士团的荣誉起誓，不将达斯特军团赶出奥拉星，誓不罢休！"), action="movie990_3")])))
talk["240_990_afterMovie990_3"] = xml(cx(ARTHUR2, R("神武月，你到底在犹豫什么？！")),
                                      cx(SHENWU, R("我……我不能……")),
                                      cx(BLACK_PRINCE, R("懦夫。")),
                                      cx(ARTHUR2, R("黑王子，收回你的话！"), ch(R("总指挥，我愿意主动请战！"), nested=[
                                          cx(ARTHUR2, R("好，#username#！让他们知道，我们奥拉星只有勇士，没有懦夫！"),
                                             ch(R("遵命！"), action="goto991", taskId=990))])))
talk["194_991_aolafight10"] = xml(cx(FLORA, R("#username#，对方实力不弱，小心了！")),
                                  cx(LANDING, R("就让达斯特人见识一下奥拉星的实力吧！"), ch(R("我已经准备好了，来吧！"), action="movie991")))
talk["94_991_afterMovie991"] = xml(cx(LANDING, R("#username#，小心了！新出现的雷帝神不只是分身那么简单。")),
                                   cx(FLORA, R("对！虽然变成了三个，力量却并没有完全被削弱，只有最右侧的分身似乎有缺陷。")),
                                   cx(LANDING, R("打败这三个雷帝神需要时间，#username#，你能先拖住最右侧的雷帝神吗？"),
                                      ch(R("我一定会竭尽全力的！"), action="goto992", taskId=991)))
talk["210_992_aolafight10"] = xml(cx(BLACK_PRINCE, R("与我为敌？"), action="fightWithLeiShen"))
talk["1_992_afterMovie992_1"] = xml(cx(HELLO, R("这是怎么回事？！")),
                                    cx(BLACK_PRINCE, R("你们逃不掉的！")),
                                    cx(BLACK_PRINCE, R("这场战争如同一盘棋，一切都在我的掌控当中！")),
                                    cx(BLACK_PRINCE, R("你们将和要塞一起，灰——飞——烟——灭！")),
                                    cx(MYSTERY, R("黑王子殿下，我们走！")),
                                    cx(LANDING, R("你！"), ch(R("别跑！"), action="movie992_2")))
talk["1_992_afterMovie992_3"] = xml(cx(HELLO, R("能挡下兰丁的攻击，看来也只有拉贝尔了……"), ch(R("拉贝尔……"), action="goto993", taskId=992)))
talk["240_993_aolafight10"] = xml(cx(ARTHUR2, R("真想不到，拉贝尔居然会在达斯特要塞出现。")),
                                  cx(ARTHUR2, R("这个情报非常重要，我们必须马上离开这里，向总司令汇报。")),
                                  cx(HELLO, R("可是到处都是浓烟，HELLO什么都看不到了！")),
                                  cx(ARTHUR2, R("大家不要慌！这种情况下，更加需要保持冷静。")),
                                  cx(ARTHUR2, R("根据我的观察，这次爆炸似乎和电子线路有关。"), ch(R("请交给我去处理吧！"), action="ShowWirePanel")))
talk["235_993_afterMovie993_1"] = xml(cx(KNIGHT, R("报告团长，我们被大火包围了！")),
                                      cx(HELLO, R("再这样下去，我们都会困死在这里！"), ch(R("咦，那是谁！"), action="movie993_2")))
talk["1_993_afterMovie993_2"] = xml(cx(HELLO, R("HELLO看到了，那是机械八爪鱼！")),
                                    cx(OCTO, R("我一定会救你们出去的！"), ch(R("谢谢你！谢谢你！"), action="movie993_3")))
talk["1_993_afterMovie993_4"] = xml(cx(HELLO, R("主人，我们也快点离开吧！"), ch(R("好，我们走！"), taskId=993)))
talk["240_994_aolafight1"] = xml(cx(ARTHUR2, R("全靠机械八爪鱼，我们才能顺利撤出达斯特要塞。"), ch(R("无论如何，我们都要治好它！"), nested=[
    cx(ARTHUR2, R("它的伤很重，我要马上带它回蓝宝石要塞接受治疗。")),
    cx(ARTHUR2, R("#username#，请你代我向司令官麦哲伦汇报这次战役的详情吧。"), ch(R("是！"), taskId=994))])))
talk["9_995_maintown2"] = xml(cx(CHIEF, CHIEF_GREETING, ch(R("奥拉大决战"), nested=[
    cx(CHIEF, R("#username#，做得好！奥拉星永远都不会向侵略者低头！")),
    cx(CHIEF, R("为了嘉许你的出色表现，我现在就将代表着勇气和无畏的奥拉勋章颁发给你！"), ch(R("谢谢司令官的奖励！"), taskId=995))])))

# ---------------------------------------------------------------- 906 傀儡之线 (思伍德's side quest, 原始林地)
# taskext/task906 and taskpanel/tp906 (December 2012); words: 4399's video 奥拉星傀儡之线 (video_30197). Its start is
# not in the video: 木羊羊's own line of the 2013 data and the quest's button, which plays the script's film and starts it.
MUYANG, BABILU = 176, 222
quest(906, "傀儡之线", [907, 908, 909, 910, 960], 11, [150], 3, "siwude3")
starters["906"]["line"] = 2
step_panels(906, [907, 908, 909, 910, 960])
scene_row("siwude3", 906, [907, 908, 909, 910, 960], [906])
start["176_906_siwude3"] = xml(cx(MUYANG, D("为什么我总是嘴馋……"), ch("傀儡之线", action="906_starter")))
talk["176_907_siwude3"] = xml(cx(HELLO, R("主人，芭比鹿怎么了，居然在攻击木羊羊？！"), ch(R("该不会是木羊羊又偷了人家的吃的吧。"), nested=[
    cx(HELLO, R("照木羊羊那么贪吃的习惯来说很有可能……")),
    cx(HELLO, R("可是HELLO觉得芭比鹿的攻击太凶狠了。"), ch(R("说的也是。"), nested=[
        cx(HELLO, R("咳咳！芭比鹿，HELLO觉得，就算木羊羊偷了你的吃的，你这也下手太重了哦！"), action="906_nextTalk")]))])))
talk["176_907_nextTalk"] = xml(cx(BABILU, R("一个也不能放走！！"), ch(R("……好可怕的眼神。"), nested=[
    cx(MUYANG, R("芭比鹿已经不认识我了！"), ch(R("不认识你？这是怎么一回事啊？"), action="908_startTalk", taskId=907))])))
_babilu908 = cx(HELLO, R("主人小心，芭比鹿冲过来了！"), ch(R("看我制服它。"), action="908_fight"))
talk["222_908_siwude3"] = xml(_babilu908)
talk["222_908_fightLose"] = xml(_babilu908)
talk["222_909_siwude3"] = xml(cx(MUYANG, R("昨天芭比鹿还说要带我去爬山的，今天芭比鹿居然不认识我了。"), ch(R("到底发生了什么事情？"), nested=[
    cx(HELLO, R("主人，你刚才有没有注意到，芭比鹿有些不一样。"), ch(R("这还用说，一看眼睛就知道了。"), nested=[
        cx(HELLO, R("HELLO要说的不是芭比鹿的眼睛，除了眼睛，芭比鹿还有个让人觉得奇怪的地方……"), action="909_petDizzy")]))])))
talk["176_909_nextTalk"] = xml(cx(MUYANG, R("我发现了，今天的芭比鹿居然没有影子！！")),
                               cx(MUYANG, R("究、究竟，发生了什么事情？！"), ch(R("这……居然没有影子……"), action="909_thoughtReturn")))
talk["176_909_nextTalk2"] = xml(cx(MUYANG, R("我要帮助芭比鹿，我想，只要能帮芭比鹿找回影子，一定能让它恢复原样的。"),
                                   ch(R("那是什么？！木羊羊小心！"), action="909_attack")))
talk["176_909_nextTalk3"] = xml(cx(HELLO, R("主人，HELLO怀疑芭比鹿的异变跟这几根黑线有关系！"), ch(R("按照逻辑来说，这样的解释是最正确的了。"), nested=[
    cx(MUYANG, R("不管那是什么东西，我都绝对不会放弃芭比鹿的！"), ch(R("嗯，木羊羊好样的。"), taskId=909))])))
talk["176_910_siwude3"] = xml(cx(MUYANG, R("芭比鹿，芭比鹿，你醒醒啊！"), ch(R("哎，完全叫不醒啊。"), nested=[
    cx(HELLO, R("主人，芭比鹿身上好像有个什么东西。"), ch(R("在哪里？啊，我看到了。"), action="910_findProblem", taskId=910))])))
talk["176_960_siwude3"] = xml(cx(HELLO, R("傀儡之线？傀儡，是指受别人操控，自己没法控制自己的意思吧。"), ch(R("没错，看来多克特又发明了一个麻烦的东西。"), nested=[
    cx(MUYANG, R("救芭比鹿的秘密一定就在这个遥控器里！"), ch(R("我来看看怎么使用。"), action="910_game"))])))
talk["176_960_nextTalk2"] = xml(cx(HELLO, R("主人，木羊羊爆发出的力量很可怕啊。"), ch(R("因为木羊羊的特攻能力很强呀。"), nested=[
    cx(HELLO, R("这么说来，木羊羊的特攻能力可是很高的，是亚比中数一数二的呢。"), ch(R("没错。"), nested=[
        cx(BABILU, R("咦，你们怎么了，木羊羊，你怎么哭了？"), ch(R("看来芭比鹿什么都不记得了。"), nested=[
            cx(HELLO, R("（对芭比鹿仔细讲了事情的经过）")),
            cx(BABILU, R("木羊羊，谢谢你！")),
            cx(BABILU, R("也谢谢你们，奥拉星的小英雄！"), ch(R("小事而已！"), nested=[
                cx(MUYANG, R("#username#，下次来思伍德一定要找我，我就住在原始林地的蘑菇小屋里哦！")),
                cx(BABILU, R("但是这家伙很贪玩，不是什么时候都在家的，能不能碰到它就看你的运气了。"),
                   ch(R("好，我知道了。"), taskId=960))]))]))]))])))


# ================================================================ 2011's side quests of 异空间 that the 2013 tables lack
# Their scripts (taskext) and panels (taskpanel) are in the 2013 files; the tables, the server and the conversations are lost.
# ---------------------------------------------------------------- 287 摩格的三个愿望 (费尔区, side quest of 2011)
# taskext/task287 and taskpanel/tp287; words: 4399's video 摩格的3个愿望 (video_8859). The 火炉 in the 火山山口
# starts it when clicked (its script: ON_CLIENT_START) and turns into 摩格; the first wish is a wild 埃拉多夫 of the
# room beaten, the second the 火炉零件 (118) the script puts in the 火山山脚, the third the fight with 摩格 (10066,
# Lv50 as in the video). No video shows 摩格 while the 零件 is looked for: he has no line then.
MOGE = 75
quest(287, "摩格的三个愿望", [288, 289, 290, 291, 292, 293], 11, [150], 5, "feier3", step_types={289: (101, "15,1")})
starters["287"]["line"] = 2
step_panels(287, [288, 289, 290, 291, 292, 293])
scene_row("feier3", 287, [288, 289, 290, 291, 292, 293], [287])
scene_row("feier2", 287, [291])
_moge288 = cx(MOGE, R("呼哇！我是整个宇宙中最强最强最强的！火！炉！怪！"), ch(R("你只是一个烤箱而已啊。"), nested=[
    cx(MOGE, R("呼哇！你居然说我只是一个烤箱！我好难过！"), ch(R("啊，你这么容易低落啊。"), nested=[
        cx(MOGE, R("呼哇！小家伙，我看得起你，就让你来和我决斗吧！"), ch(R("我好像没有说要和你决斗吧。"), nested=[
            cx(MOGE, R("不过和我决斗，要先满足我三个愿望，我才愿意和你对战。"), ch(R("无视我……"), nested=[
                cx(MOGE, R("事不宜迟，第一个愿望！呼哇！去打败埃拉多夫吧！"), ch(R("埃拉多夫？"), taskId=288))]))]))]))]))
talk["75_288_seemonster"] = xml(_moge288)
talk["75_289_feier3"] = xml(cx(MOGE, R("打败埃拉多夫了吗？")))
talk["75_290_feier3"] = xml(cx(MOGE, R("打败埃拉多夫了啊！怎么这么快！上次我打败它用了三天三夜呢！我好失落！"),
                               ch(R("这个……说说第二个愿望吧！"), nested=[
    cx(MOGE, R("呼哇！我经常会把自己身上的零件丢落了，帮我找回来吧。"), ch(R("真是个丢三落四的火炉啊！"), nested=[
        cx(MOGE, R("呼哇！我错了！我以后再也不会丢三落四了！我好内疚啊！这个零件应该在火山山脚那里啊。"),
           ch(R("好吧，我去找找看！"), taskId=290))]))])))
# The third wish: refused, 摩格 fights (the script's 75_293_showPanel shows the talk getPetEgg).
talk["75_292_feier3"] = xml(cx(MOGE, R("这么快就找到了我的零件！我上次找了五天五夜都没有找到啊！我好失败！"),
                               ch(R("说吧！第三个愿望是什么？"), nested=[
    cx(MOGE, R("第三个愿望就是……呼哇！我还想要三个愿望啊！！！"), ch(R("你休想得寸进尺！！"), taskId=292, action="75_293_showPanel"))])))
_moge293 = cx(MOGE, R("我要和你对战！成为宇宙最强！"), ch(R("不怕你！就等这一刻了！"), action="293_fight"))
talk["75_293_getPetEgg"] = xml(cx(MOGE, R("你居然不答应我！我好受挫！我好自卑！")), _moge293)
talk["75_293_feier3"] = xml(_moge293)
talk["75_293_win"] = xml(cx(MOGE, R("我居然被打败了！我是宇宙最弱最弱最弱的了！我好崩溃！")),
                         cx(MOGE, R("我要每天苦练！我一定要打败你！"), ch(R("好啊！等着你！"), taskId=293)))


# ---------------------------------------------------------------- 338 炎蘑菇挡路 (费尔区, side quest of 2011)
# taskext/task338 and taskpanel/tp338; words: 4399's video 炎蘑菇挡道 (video_8653). The start is the video's first
# talk with the 炎蘑菇; the fights are the script's (炎蘑菇 Lv30, 40, 50; 火巨人 Lv50, the video's), and a lost fight
# is fought again with the line that started it. The 火巨人 stands in 费尔村落 on the 炎蘑菇's nest, as in the video.
YANMOGU, HUOJUREN = 78, 79
quest(338, "炎蘑菇挡路", [339, 340, 341, 342, 343, 344, 345], 11, [150], 5, "feier2")
starters["338"]["line"] = 2
step_panels(338, [339, 340, 341, 342, 343, 344, 345])
scene_row("feier2", 338, [339, 340, 341, 342, 343, 345], [338])
scene_row("feier1", 338, [344])
start["78_338_feier2"] = xml(cx(YANMOGU, R("回去吧，这条路已经禁止通行了，咕咕。"), ch(R("为什么不能通行？"), starterId=338)))
_mogu339 = cx(YANMOGU, R("咕咕咕，不让你过去。"), ch(R("就要过去。"), action="340_fight", taskId=339), ch(R("不理你。")))
talk["78_339_feier2"] = xml(cx(YANMOGU, R("反正不能让你上去，咕咕。"), ch(R("我偏要过去。"), nested=[_mogu339])))
talk["78_340_feier2"] = xml(cx(YANMOGU, R("咕咕咕，不让你过去。"), ch(R("就要过去。"), action="340_fight"), ch(R("不理你。"))))
talk["78_340_lose"] = talk["78_340_feier2"]
_mogu341 = cx(YANMOGU, R("虽然你打赢了我们，但还是不能让你过去，咕咕。"), ch(R("你们还想打？"), action="341_fight"))
talk["78_340_win"] = xml(_mogu341)
talk["78_341_feier2"] = xml(_mogu341)
talk["78_341_lose"] = xml(_mogu341)
_mogu342 = cx(YANMOGU, R("绝对不能……让你过去，咕……咕。"), ch(R("你们真的还想打？"), action="342_fight"))
talk["78_341_win"] = xml(_mogu342)
talk["78_342_feier2"] = xml(_mogu342)
talk["78_342_lose"] = xml(_mogu342)
_mogu343 = [cx(YANMOGU, R("咕咕咕，我们不想攻击人，咕咕咕，我们的巢穴被火巨人占领了。")),
            cx(YANMOGU, R("咕咕咕，宝宝被放在火山口靠火山的热量孵化。")),
            cx(YANMOGU, R("咕咕咕，不让你过去，咕咕咕，保护宝宝，咕咕咕，不让你去火山口。")),
            cx(YANMOGU, R("咕咕咕……"), ch(R("我这就去帮你们赶走火巨人！"), taskId=343))]
talk["78_342_win"] = xml(cx(HELLO, R("不要再打了！！！"), ch(R("你们是有什么苦衷吗？为什么不让我通过呀？！"), nested=_mogu343)))
talk["78_343_feier2"] = xml(*_mogu343)
_juren344 = cx(HUOJUREN, R("吼……你侮辱了强大的火巨人，承受火巨人的怒火吧！"), ch(R("把巢穴还给炎蘑菇！"), action="344_fight"))
talk["79_344_feier1"] = xml(cx(HUOJUREN, R("吼吼……快离开强大的火巨人的领地。"), ch(R("这明明是炎蘑菇的巢穴，你这个可恶的恶霸！"), nested=[_juren344])))
talk["79_344_lose"] = xml(_juren344)
talk["79_344_win"] = xml(cx(HUOJUREN, R("强大的火巨人居然败了。"), ch(R("快点离开炎蘑菇的巢穴！"), action="344_monsterleave")))
talk["78_345_feier2"] = xml(cx(YANMOGU, R("咕咕咕，火巨人被赶走了？"), ch(R("嗯！火巨人已经被我打跑！"), nested=[
    cx(YANMOGU, R("咕咕咕！咕咕咕！我们可以回家啦！"), ch(R("以后可不许再攻击别人啦！"), nested=[
        cx(YANMOGU, R("咕…咕…不会了，太谢谢你啦！"), ch(R("快带着你们的宝宝回家吧。"), action="missionfinish"))]))])))

# ---------------------------------------------------------------- 153 恐怖！遭遇沙漠中的夜眼风魔 (索里德, side quest of 2011)
# taskext/task153 and taskpanel/tp153; words: 4399's video 沙漠中的夜眼风魔 (video_9134). 猫王艾维斯 (17) of the 索里德城镇
# gives it (his quest list names it so); the 沙漠龙卷风 of the 风暴之眼 (suolide3) hides 夜眼风魔 (34), whose eyes knock the
# player out (the script's films; he wakes up in the 城镇); the 光能射线 neutralizes them, then the fight (10081, Lv30 as
# in the video). His first words and those that report to 艾维斯 come after an empty line, as the video shows them.
AIWEISI, YEYAN = 17, 34
quest(153, "恐怖！遭遇沙漠中的夜眼风魔", [154, 155, 156, 157, 158, 159], 11, [150], 2, "suolide3", step_types={156: (101, "10081,1")})
starters["153"]["line"] = 2
step_panels(153, [154, 155, 156, 157, 158, 159])
scene_row("suolide4", 153, [154, 158], [153])
scene_row("suolide3", 153, [154, 155, 156, 157, 159])
start["17_153_suolide4"] = xml(cx(AIWEISI, "", ch(R("夜眼风魔的传说。"), nested=[
    cx(AIWEISI, R("小勇士，最近<font color='#FF6600'>索里德区</font>经常出现来因不明的沙漠龙卷风，不少居民也都看到一只怪物，"
                  "据说他有六只可怕的眼睛，使得索里德的居民人心惶惶，你能帮我们查明真相，赶走怪物吗？"),
       ch(R("我这就去解决这只怪物。"), nested=[cx(AIWEISI, R("索里德人民会感谢你的。"), ch(R("这是我应该做得。"), starterId=153))]),
       ch(R("让我再考虑考虑吧。")))])))
# He wakes up in the 城镇 (the script's openEyes film).
talk["0_0_1_154_suolide4"] = xml(cx(HELLO, R("主人~~~，主人~~~。"), ch(R("啊，头好痛！难道我被怪物吃掉了吗？"), nested=[
    cx(HELLO, R("主人，你终于清醒过来了呀。"), ch(R("到底发生了什么事？"), nested=[
        cx(HELLO, R("主人，你受到怪物眼睛释放的一种特定频率的射线的影响，昏迷了一段时间。"), ch(R("原来如此，但那怪物为什么没有吃掉我呢？"), nested=[
            cx(HELLO, R("我也不清楚，不过是那怪物将主人送回到新世界的呢。"), ch(R("是怪物送我回来的？HELLO，有办法可以隔绝射线的影响么？"), nested=[
                cx(HELLO, R("用<font color='#FF6600'>光能脉冲</font>应该就可以改变射线的频率，中和掉射线的影响了。主人。"),
                   ch(R("哦，光能脉冲可以中和射线的影响。"), taskId=154))]))]))]))])))
# The rays neutralized: 夜眼风魔 stands there; the fight (a lost one is fought again with the same words).
_ready = cx(HELLO, R("夜眼风魔非常的强大，你准备好与他进行战斗了么？"), ch(R("准备好了。"), action="ReadyToFight"), ch(R("还没准备好。")))
talk["0_0_1_155_suolide3"] = xml(cx(HELLO, R("主人，小心射线！"), ch(R("我没事，这次没有再受到射线的影响了。"), taskId=155, nested=[_ready])))
talk["0_0_fightFailDialog"] = xml(_ready)
talk["34_156_suolide3"] = xml(_ready)
talk["34_157_suolide3"] = xml(cx(YEYAN, R("一不小心，让你钻了空子，下次一定好好教训你。"), ch(R("怎么会呢？你肯定是个善良的亚比。"), nested=[
    cx(YEYAN, R("你太天真了。要是你没有打败我，我早就将你吃了。"), ch(R("但是你并没有吃掉我啊，请你以后也不要刮龙卷风暴了。"), nested=[
        cx(YEYAN, R("哼！既然败给你，我也没什么好说的，下次我要全力打倒你，名正言顺地制造我的沙漠风暴。"),
           ch(R("哈哈，那你可要加油喽！"), taskId=157))]))])))
talk["17_158_suolide4"] = xml(cx(AIWEISI, "", ch(R("风暴停止了，制造风暴的是一只叫做夜眼风魔的亚比。"), nested=[
    cx(AIWEISI, R("夜眼风魔？哦，我想起来了，我小的时候见过一只长着六个眼睛的亚比。")),
    cx(HELLO, R("是啊！主人被它打败后不但没有受到伤害，还被送到了新世界。")),
    cx(AIWEISI, R("这么说，最近许多迷路的村民神奇地回到城镇，也应该是夜眼风魔所为。")),
    cx(HELLO, R("外表冷酷，内心善良，夜眼风魔真有趣呀！我们去劝他和居民重归于好吧！"), ch(R("好的，我们这就去找夜眼风魔。"), taskId=158))])))
talk["34_159_suolide3"] = xml(cx(YEYAN, R("你又来干什么？"), ch(R("劝你和村民重归于好呀！我知道你很善良，救过很多人。"), nested=[
    cx(YEYAN, R("你你……你可不要到处乱说，我可是既邪恶又恐怖的夜眼风魔。"), ch(R("原来你还会害羞呢。"), nested=[
        cx(YEYAN, R("这样吧！我送你一个亚比蛋，不过，我不会回村子。我会继续照顾好村民的，你不要把我的事到处讲。"),
           ch(R("谢谢你的馈赠，我会保守我们间的秘密的。"), taskId=159))]))])))

# ---------------------------------------------------------------- 237 虾蟹不宁的沃尔特 (沃尔特, side quest of 2011)
# taskext/task237 and taskpanel/tp237; words: 4399's video 虾蟹不宁的沃尔特 (video_10223), which starts at the first
# fight: 拉布's words and the 螃蟹三兄弟's quarrel are lost (HELLO says the panels' texts), and the 螃蟹三兄弟's first line
# is under the video's title (its two answers are seen). The three are one NPC (56) with three pictures: 老三 (icon 1,
# 10073), 老二 (2, 10074), 老大 (3, 10075), fought one after the other; they stand in the 回音海岸 (woerte1), as in the
# video. Step 240 (the panel says the same as 239's) gives the 可拉蟹的亚比蛋 of the end panel (the script's getPetEgg
# talk is lost): the 螃蟹三兄弟's own line of the 2013 data and the quest's button.
LABU, CRABS = 52, 56
quest(237, "虾蟹不宁的沃尔特", [238, 239, 240], 11, [150], 4, "woerte1")
starters["237"]["line"] = 2
step_panels(237, [238, 239, 240])
scene_row("woerte3", 237, [], [237])
scene_row("woerte1", 237, [238, 239, 240])
start["52_237_woerte3"] = xml(cx(LABU, D("最喜欢与可爱的亚比一起快乐地生活啦！"), ch("虾蟹不宁的沃尔特", nested=[
    cx(HELLO, P("螃蟹三兄弟似乎为了什么正争论不休呢，这可能就是他们互相斗殴的原因，快过去打听看看吧！"), ch(OK, starterId=237))])))
_crabs239 = cx(HELLO, P("去挑战螃蟹三兄弟，为它们分出高下吧！"), ch(R("让你们试试我的厉害吧！"), action="239_fighting1"),
               ch(R("我准备准备再来挑战你们！")))
talk["56_238_woerte1"] = xml(cx(HELLO, P("去挑战螃蟹三兄弟，为它们分出高下吧！"), ch(R("让你们试试我的厉害吧！"), taskId=238, action="239_fighting1"),
                                ch(R("我准备准备再来挑战你们！"), taskId=238)))
talk["56_239_woerte1"] = xml(_crabs239)
talk["56_239_onBadFighting1"] = xml(_crabs239)
_crabs2 = cx(CRABS, R("居然打败老三！换我上！"), ch(R("来吧"), action="239_fighting2"), iconId=2)
talk["56_239_onGoodFighting1"] = xml(_crabs2)
talk["56_239_onBadFighting2"] = xml(_crabs2)
_crabs3 = cx(CRABS, R("居然打败了老二和老三！我来挑战你！"), ch(R("来吧"), action="239_fighting3"), iconId=3)
talk["56_239_onGoodFighting2"] = xml(_crabs3)
talk["56_239_onBadFighting3"] = xml(_crabs3)
talk["56_239_onGoodFighting3"] = xml(cx(CRABS, R("嚓嚓嚓！我们居然被打败了！ 可是你还是没有分出我们谁是第一啊！"), iconId=3, *[ch(R("什么嘛！很明显了，我第一！"), nested=[
    cx(CRABS, R("嚓！好像有道理。"), iconId=1),
    cx(CRABS, R("嚓嚓！三弟好像说的有道理。"), iconId=2),
    cx(CRABS, R("嚓嚓嚓！难道我们不用比第一了吗？"), ch(R("你们为什么一定要比第一啊？"), nested=[
        cx(CRABS, R("嚓！对啊！我们为什么争呢？"), iconId=1),
        cx(CRABS, R("嚓嚓！好像当年有个人问了我们一句什么话？"), iconId=2),
        cx(CRABS, R("嚓嚓嚓！对对对！他问我们：“你们三兄弟谁最强？”"), iconId=3),
        cx(CRABS, R("所以我们就开始比第一了。"), ch(R("……你们不用争了，我才是第一！"), nested=[
            cx(CRABS, R("嚓！大哥、二哥，那我们怎么办？"), iconId=1),
            cx(CRABS, R("嚓嚓！回去好好练过再来和他打！"), iconId=2),
            cx(CRABS, R("嚓嚓嚓！我们三兄弟合力！一定能打败你这个“第一”！"), ch(R("打败我之前，可要好好守护沃尔特！"), nested=[
                cx(CRABS, R("嚓！我OK！"), iconId=1),
                cx(CRABS, R("嚓嚓！没问题！"), iconId=2),
                cx(CRABS, R("嚓嚓嚓！等着瞧！"), ch(R("这三只螃蟹还真逗！"), taskId=239), iconId=3)]), iconId=3)]), iconId=1)]), iconId=3)])]))
talk["56_240_woerte1"] = xml(cx(CRABS, D("嚓嚓！我们是螃蟹三兄弟！"), ch("虾蟹不宁的沃尔特", taskId=240), iconId=2))


# ---------------------------------------------------------------- 243 沃尔特的水怪！闪光的真相 (沃尔特, side quest of 2011)
# taskext/task243 and taskpanel/tp243; the name is the quest's button in 4399's video of it, which starts with the 光片鱼
# gathered (雷米 and the 望远镜, the 闪光河豚 beaten): the light on the 回音海岸's sea (its click starts the quest), the
# 光能脉冲 shot at the 水怪 and 雷米's ask are lost (HELLO says the panels' texts). The 光片鱼 (59) are won from the
# 霹雳河豚 of the 沉船遗迹 (battle drop: planetacts.ts WILD_DROPS; the 电击河豚 the panel names too is no longer wild in
# 2013); three are handed to 雷米 at 264 for the 望远镜 (110: tasks.ts STEP_GIFTS). The 闪光河豚 is the script's (30016).
FISH_REMY = 48
quest(243, "沃尔特的水怪！闪光的真相", [244, 266, 245, 246, 264, 247], 11, [150], 4, "woerte1")
starters["243"]["line"] = 2
step_panels(243, [244, 266, 245, 264, 247])
panels["246"] = {"cn": "mmo.taskpanel.task243.Task246", "fn": "taskpanel/tp243"}
scene_row("woerte1", 243, [244, 266, 245, 246, 264, 247], [243])
scene_row("woerte2", 243, [245, 246, 264])
REMY_GREETING = R("只有不要钱的东西，没有不好吃的东西！")
P246 = P("与电击河豚或霹雳河豚对战获得三个光片鱼后，交付给雷米。")
talk["1_244_seemonster"] = xml(cx(HELLO, P("用光能脉冲射击水怪！"), ch(OK, taskId=244)))
talk["1_266_afraidmonster"] = xml(cx(HELLO, P("到沃尔特区询问当地人，如何打败闪光水怪。"), ch(OK, taskId=266)))
talk["48_245_woerte2"] = xml(cx(FISH_REMY, REMY_GREETING, ch("沃尔特的水怪！闪光的真相", nested=[cx(HELLO, P246, ch(OK, taskId=245))])))
talk["48_246_woerte2"] = xml(cx(FISH_REMY, REMY_GREETING, ch("沃尔特的水怪！闪光的真相", nested=[cx(HELLO, P246, ch(OK))])))
talk["48_264_woerte2"] = xml(cx(FISH_REMY, REMY_GREETING, ch("沃尔特的水怪！闪光的真相", nested=[
    cx(FISH_REMY, R("这么快就收集到了！看在你这么英勇的份上，我就悄悄告诉你我的绝技吧！其实就是我的超级无敌望远镜！！！"),
       ch(R("不是吧，你确定就是这个望远镜？"), nested=[
        cx(FISH_REMY, R("小勇士，你居然用怀疑的眼神看着我，你去试试就知道了啊！不管用不要钱！"), ch(R("好吧，我就相信你吧。"), taskId=264))]))])))
talk["1_247_seefish"] = xml(cx(HELLO, R("原来不是水怪！是一群美丽的光片鱼！"), ch(R("是呀！刚才吓死我们了！"), nested=[
    cx(HELLO, R("费了好大力气得到的望远镜，望到的只是光片鱼！"), ch(R("没关系啦！我们也得知了水怪的真相呀！"), action="247_afterseefish"))])))
_puffer247 = cx(HELLO, R("主人，闪光河豚要欺负可爱的光片鱼了，我们快救光片鱼吧！"), ch(R("好啊！我们来打败闪光河豚！"), action="247_aftereatfish"))
talk["1_247_eatfish"] = xml(_puffer247)
talk["1_247_lose"] = xml(_puffer247)
talk["1_247_win"] = xml(cx(HELLO, R("好极了！我们成功击退了闪光河豚！"), ch(R("是啊！你瞧光片鱼们多开心啊！"), taskId=247)))


# ---------------------------------------------------------------- 368 变异库斯特 (艾夕区, side quest of 2011, in 幻影冰宫)
# taskext/task368 and taskpanel/tp368 (its name is the panel's); words: 4399's video 变异的库斯特 (video_8860). In 通幽小路
# (fbaixi3) a 受伤的村民 (88) calls for help; once the room's 亚比 are beaten he (89) tells of the 库斯特 and runs off, which
# starts the quest and does 369; in 冰霜断崖 (fbaixi4) HELLO warns (the script's HELLO talk -370) and the step is done
# when the 变异库斯特 has gone (the 副本's own fight).
VICTIM, VICTIM2 = 88, 89
quest(368, "变异库斯特", [369, 370], 11, [150], 1, "fbaixi3")
starters["368"]["line"] = 2
step_panels(368, [369, 370])
scene_row("fbaixi3", 368, [369], [368])
scene_row("fbaixi4", 368, [370])
start["88_368_fbaixi3"] = xml(cx(VICTIM, R("救我！救救我！"), ch(R("这里还真多怪物。看我一一打败你们！"), action="368_help_bubble_remove")))
talk["89_369_fbaixi333"] = xml(cx(VICTIM2, R("天啊！这些怪物太可怕了，特别是那只库斯特！我还以为我没命了！"), ch(R("怎么回事？"), nested=[
    cx(VICTIM2, R("我无意进入这里，刚才遇到一只无比凶猛的库斯特！好不容易逃走，又遇到一大群怪物，太可怕了！"),
       ch(R("别害怕，我去看看怎么回事。"), nested=[
        cx(VICTIM2, R("谢谢你！我看我还是趁早离开这个可怕的地方了。"), ch(R("你可要注意安全啊！"), action="368_start"))]))])))
talk["1_-370_hello"] = xml(cx(HELLO, R("主人！不要大意！这里散发着很强的力量！应该是有野兽在附近。"), ch(R("我才不会害怕，来吧！"))))


# ---------------------------------------------------------------- 1140 寻找音符 (星光游乐园, side quest of 2013)
# taskext/task1140 and taskpanel/tp1140 (its name and steps are the panels'; 1145 is another quest's id). Words: 4399's
# video 卡卡鸭来啦！ (video_37565), word for word. 卡卡 (265) is clicked in 星光游乐园: the film of the notes flying
# (no words before it in the video), then he asks; the notes are found in 艾夕区's 冰雕广场, 海文花园's 天空大陆
# and the 上古神殿, where they are put in order (串音符) and he flies home. Its area (119, among the side quests,
# named after it) is the revival's: the later tables lost the quest.
KAKA = 265
quest(1140, "寻找音符", [1141, 1142, 1143, 1144, 1146], 11, [150], 119, "amusementpark")
starters["1140"]["line"] = 2
step_panels(1140, [1141, 1146])
for _s in (1142, 1143, 1144):
    panels[str(_s)] = {"cn": f"mmo.taskpanel.task1140.TaskPanel{_s}", "fn": "taskpanel/tp1140"}
scene_row("amusementpark", 1140, [1141], [1140])
scene_row("aixiscene1", 1140, [1142])
scene_row("haiwen1", 1140, [1143])
scene_row("temple1", 1140, [1144, 1146])
start["265_1140_amusementpark"] = xml(cx(KAKA, "", action="1141_flyingnotes"))
talk["265_1141_amusementpark"] = xml(cx(KAKA, R("嘎嘎嘎，你好，请问你知道哪里能找到美妙的音符吗？")),
    cx(HELLO, R("音符啊？HELLO得好好想想，主人，你知道哪里有音符吗？"), ch(R("这还真把我难倒了，不过，你要找音符干什么呢？"), nested=[
        cx(KAKA, R("因为，音符是这个世界上最美妙的东西了。")),
        cx(KAKA, R("美妙的音符，可以让花瞬间开放，可以让哭泣的孩子立刻绽放笑容，可以让迷路的人马上找到方向。"),
           ch(R("说得这么神，看来不帮你都不行了。"), nested=[
            cx(KAKA, R("我刚从星光游乐园找到了♪，想去别的地方找找看，你能陪我一起去吗？"), ch(R("可是……可是我好像还有点事啊。"), nested=[
                cx(KAKA, R("嘎~~~~那怎么办，我太容易迷路了。我在来星光游乐园的路上已经迷路了999回了，最后还是一个叫“燕尾怪盗”的亚比直接带着我飞了过来。")),
                cx(HELLO, R("主人，我们就帮帮它嘛！HELLO都不忍心丢下它的！"), ch(R("（一咬牙）好吧，你要去哪里，我陪你去！"), nested=[
                    cx(KAKA, R("嘎嘎，听说冰雪的世界里，能够收集到冰花开放的声音，去那里看看吧。")),
                    cx(HELLO, R("冰雪的世界，就是艾夕区吧。"), ch(R("走，去看看。"), taskId=1141))]))]))]))])))
P_NOTE = P("陪小鸭子找到它心目中的音符吧。")
for _s, _sc in ((1142, "aixiscene1"), (1143, "haiwen1"), (1144, "temple1")):
    talk[f"265_{_s}_{_sc}"] = xml(cx(HELLO, P_NOTE, ch(OK)))
talk["265_1142_found"] = xml(cx(KAKA, R("就是这个。嘎嘎嘎嘎，好开心，这么珍贵的冰花的声音很难得。"), ch(R("你开心就好。接下来要去哪里寻找音符呢？"), nested=[
    cx(KAKA, R("嘎嘎，听说云彩的国度里，有云彩的呼吸声。")),
    cx(HELLO, R("云彩的国度呀？HELLO如果没猜错的话，应该是海文花园吧。"), ch(R("向海文花园进发！"), taskId=1142))])))
talk["265_1143_found"] = xml(cx(KAKA, R("嘎嘎嘎嘎，这是我向往很久的云彩的呼吸声耶！"), ch(R("我真是太厉害了，这都能找到。"), nested=[
    cx(HELLO, R("主人千万别骄傲哦，骄傲容易让人退步的。"), ch(R("好，继续保持我深沉的形象。"), nested=[
        cx(KAKA, R("嘎嘎，听说有金色月亮倒影的地方，能找到月亮的耳语声呢。")),
        cx(HELLO, R("金色月亮倒影的地方？哎呀，这可难住HELLO了，让HELLO好好想想。")),
        cx(HELLO, R("主人，HELLO知道了，是上古神殿！"), ch(R("聪明！去上古神殿咯！"), taskId=1143))]))])))


def _play1146():
    return cx(KAKA, R("世界上最美妙的音符都在这里了，可以演奏出最美妙的音乐了。"), ch(R("这……怎么演奏？"), nested=[
        cx(KAKA, R("只要把它们按照顺序排好就行了呀！"), ch(R("我来试试。"), action="1146_playmusic"))]))


# The video goes on from the last note to the music without a break: 1144 is done as 卡卡 thanks the player.
talk["265_1144_found"] = xml(cx(KAKA, R("嘎嘎嘎嘎，月亮的耳语声！真的被我找到了！")),
    cx(KAKA, R("#username#，你是我的英雄。"), ch(R("哎呀，别这么说，我会不好意思的哈哈哈！"), taskId=1144, nested=[_play1146()])))
talk["265_1146_temple1"] = xml(_play1146())
talk["265_1146_duckgohome"] = xml(cx(KAKA, R("谢谢你，让我拥有了世界上最美好的东西。"), ch(R("嘿嘿，能听到这么美妙的声音，我也很开心呢！"), nested=[
    cx(KAKA, R("我得回家去了，出来太久了，再不回去就不认识回家的路了。"), ch(R("…………连回家的路都会忘吗？"), nested=[
        cx(KAKA, R("可是我永远都不会忘记这美妙的音符的。")),
        cx(KAKA, R("当然，还有你，#username# o(∩_∩)o"), ch(R("我也不会忘记你的，我们后会有期呀！"), action="1146_duckgohome"))]))])))

# ---------------------------------------------------------------- 582 神秘的水晶矿洞 (艾夕区, side quest of 2011-12)
# taskext/task582 and taskpanel/tp582 (its classes are mmo.taskPanel.*); words: 4399's video 神秘的水晶矿洞 (video_14978),
# word for word ("4399小猪" is the player). 查德 (6) in 寒冰矿场 tells of the dark 水晶矿洞 (aixiscene5); there the
# right 炎冰灯 lit with the 光能脉冲 shows the footprints (583), they lead to 飞天犬 (140, 584), who fights (585, the
# script's 10045) and tells of a strange 亚比; the left lamp brings out 雪雾怪 (141, 586), whose 幻象 (143, 144) are
# beaten again and again (587, 10144 Lv35); 查德 tells of the 冰冻射线 (588), which finds the true one (589, Lv40).
# The darkness and the lamps are RECONSTRUCTED (rebuild ScenePatches.crystalMine): the room of March 2012 has its lamps
# lit, and the script only answers what lighting them did. Clicking a 幻象 starts its fight at once in the video.
CHAD, SKYDOG, SNOWFOG = 6, 140, 141
quest(582, "神秘的水晶矿洞", [583, 584, 585, 586, 587, 588, 589], 11, [150], 1, "aixiscene3")
starters["582"]["line"] = 2
panels["582"].update({"cn": "mmo.taskPanel.Task582", "fincn": "mmo.taskPanel.Task582End"})
for _s in (583, 584, 585, 586, 587, 588, 589):
    panels[str(_s)] = {"cn": f"mmo.taskPanel.Task{_s}", "fn": "taskpanel/tp582"}
scene_row("aixiscene3", 582, [588], [582])
scene_row("aixiscene5", 582, [583, 584, 585, 586, 587, 589])
start["6_582_aixiscene3"] = xml(cx(CHAD, R("#username#，水晶矿洞中的炎冰灯突然间全部灭掉了，而且里面出现了来历不明的亚比。")),
    cx(CHAD, R("矿洞里面的工人十分害怕，全部都跑了出来，我正要前往矿洞查明真相。")),
    cx(CHAD, R("#username#，你愿意和我一起前往吗？"), ch(R("我一个人就可以了，大叔可以在外面支援我。"), nested=[
        cx(CHAD, R("那真是太感谢你了，有什么需要帮忙的可以直接找我。")),
        cx(CHAD, R("对了，矿洞里面的炎冰灯需要利用你的光能脉冲才能点燃。"), ch(R("等着我的好消息吧！"), starterId=582))])))
talk["1_583_aixiscene5"] = xml(cx(HELLO, R("主人，地上有一排排脚印耶！我们快跟上去吧！"), ch(R("好！我们顺着脚印跟上去。"), taskId=583)))
talk["140_584_aixiscene5"] = xml(cx(SKYDOG, R("谁？竟然打扰我享用最美味的凉拌星星豆！"), ch(R("对不起，我不是故意的。"), taskId=584, action="140_584_showDialog")))
_dog585 = cx(SKYDOG, R("最讨厌的就是在人家吃东西的时候被打扰了，一定要好好教训一下你！"), ch(R("真不是故意的啦！"), action="140_585_fight"))
talk["140_585_aixiscene5"] = xml(_dog585)
talk["140_585_fightFailTalk"] = xml(_dog585)
talk["140_585_fightWinTalk"] = xml(cx(SKYDOG, R("不仅打扰别人吃东西还欺负人，我…我……"), ch(R("我不是故意的，我一定要过去。"), nested=[
    cx(HELLO, R("是呀！我们只是想要调查一下到底冰洞里出了什么状况，为什么矿工全部都逃跑了。")),
    cx(SKYDOG, R("这样啊！我说怎么最近老有人来打扰我吃东西。")),
    cx(HELLO, R("那你为什么在这儿吃东西呢？")),
    cx(SKYDOG, R("有只奇怪的亚比跟我说这儿有很多我最爱吃的凉拌星星豆，我来一看，哇塞！真的耶！")),
    cx(SKYDOG, R("听你这么说，我也觉得有点奇怪。")),
    cx(HELLO, R("一定就是那只亚比捣乱的。"), ch(R("我们快去找它。"), taskId=585, action="140_585_npcDisppear"))])))
talk["1_586_aixiscene5"] = xml(cx(HELLO, P("继续在水晶矿洞中探索吧！"), ch(OK)))
talk["141_586_npcTalk"] = xml(cx(SNOWFOG, R("哈哈！想不到你们竟然找到这里来了！挺厉害的嘛！")),
    cx(HELLO, R("水晶矿洞里的恶作剧都是你弄出来的？")),
    cx(SNOWFOG, R("哈哈！是啊！是啊！")),
    cx(HELLO, R("你为什么要这么做？")),
    cx(SNOWFOG, R("好玩呀！多好玩呀！飞天狗可真笨，只要拿凉拌星星豆就骗到它了。")),
    cx(SNOWFOG, R("哈哈！太有意思了。"), ch(R("居然还不知错！"), nested=[
        cx(SNOWFOG, R("有能力你就打败我呀！来呀！来呀！哈哈！"), ch(R("我一定要打败你！"), taskId=586))])))
for _n in (141, 143, 144):
    talk[f"{_n}_587_aixiscene5"] = xml(cx(_n, "", action=f"{_n}_587_Fight"))
talk["141_587_fightWin"] = xml(cx(SNOWFOG, R("真笨啊！真笨啊！打了半天，还不知道那个是我的幻象。"), ch(R("看我把所有的幻象都打败！"), action="141_587_fightNext")))
talk["141_587_fightFail"] = xml(cx(HELLO, P("这个叫雪雾怪的亚比不仅恶作剧，而且十分猖狂，快打败它吧！"), ch(OK)))
talk["1_587_helloTalk"] = xml(cx(HELLO, R("主人，这个雪雾怪太奇怪了，怎么都打不完，不如我们去问问查德大叔该怎么办吧！"), ch(R("那我们去问问寒冰矿场的查德大叔吧！"), taskId=587)))
talk["6_588_aixiscene3"] = xml(cx(CHAD, R("原来是雪雾怪，我听欧巴爷爷说过，这种亚比其实还是很善良的，就是喜欢恶作剧。")),
    cx(CHAD, R("要制服他们，可以用你的冰冻射线，只有真正的雪雾怪，才能够被冰冻。"), ch(R("谢谢你！我们现在就去制服雪雾怪。"), taskId=588)))
talk["1_589_aixiscene5"] = xml(cx(HELLO, P("快用冰冻射线将雪雾怪的真身分辨出来吧！"), ch(OK)))
talk["141_589_fightFail"] = xml(cx(HELLO, P("快用冰冻射线将雪雾怪的真身分辨出来吧！"), ch(OK)))
talk["141_589_fightWin"] = xml(cx(SNOWFOG, R("呀！我只是恶作剧而已，你们千万不要把我关起来啊！"), ch(R("态度变得真快……你保证以后不恶作剧了？"), nested=[
    cx(SNOWFOG, R("嗯，嗯，我保证！对不起！"), ch(R("这下艾夕区的居民可以安心挖矿了。"), taskId=589))])))

# ---------------------------------------------------------------- 608 电击小拳仔历险记 (雷鸣大陆, side quest of 2011-12)
# taskext/task608 (and task608_res, its two battles of 电击小拳仔 the player picks the skills of) and taskpanel/tp608;
# the name is 4399's video 奥拉星电击小拳仔历险记 (video_16861), whose words are every line here, word for word. In
# 雷鸣海滨 HELLO sees 电击小拳仔 (151) setting off for 索里德 (609, the film of his going); in 遗迹区域 斯多恩 (25)
# chases 半沙拳手 (152) (610, the film of their running); 电击小拳仔 beats 斯多恩 with the player's help (611);
# 半沙拳手, cross at the help, asks for a fight in 风暴之眼 (612), loses it (613) and they part friends (614, the film of
# 电击小拳仔 going home). The script tells the steps done itself (ON_CLIENT_STEP) but 613's.
PUNCH, SANDFIST, STORN = 151, 152, 25
quest(608, "电击小拳仔历险记", [609, 610, 611, 612, 613, 614], 11, [150], 8, "leiming1")
starters["608"]["line"] = 2
step_panels(608, [609, 610, 611, 612, 613, 614])
scene_row("leiming1", 608, [609], [608])
scene_row("suolide1", 608, [610, 611, 612])
scene_row("suolide3", 608, [613, 614])
_go609 = [cx(PUNCH, R("背上背包，大步向前，男子汉就是要在冒险的旅途中展现魅力！"), ch(R("咦？你要去哪冒险呀？"), nested=[
    cx(PUNCH, R("听说索里德的茫茫沙漠中有着无数神秘又刺激的故事，我要去见识一下！"), ch(R("你的眼光还不错嘛。"), nested=[
        cx(PUNCH, R("男子汉电击小拳仔出发去索里德咯！"), ch(R("跑这么快……我们也跟过去瞧瞧吧。"), action="go_out_to_see"))]))]))]
start["151_608_leiming1"] = xml(cx(HELLO, R("这不是名扬雷鸣大陆的电击小拳仔吗？它好像有什么特别高兴的事情呢。"),
                                   ch(R("我们也去凑个热闹。"), starterId=608, nested=_go609)))
talk["151_609_leiming1"] = xml(*_go609)
talk["151_610_suolide1"] = xml(cx(PUNCH, R("终于来到我向往已久的地方了！")),
    cx(PUNCH, R("伴随着呼喊声，有什么正向这里奔跑过来了，男子汉电击小拳仔好激动！")),
    cx(HELLO, R("主人快看，又有黑影从那个门里面跑出来了！"), ch(R("原来喜欢躲猫猫的不止猫王了……"), nested=[
        cx(PUNCH, R("根据我的推测，正有人被欺负，男子汉这时要挺身而出。")),
        cx(SANDFIST, R("斯多恩你为什么要追着我不放啊！")),
        cx(STORN, R("半沙拳手你别跑！"), ch(R("让我来协助你吧。"), action="let_me_help_you"))])))
talk["151_611_suolide1"] = xml(cx(PUNCH, R("男子汉电击小拳仔可以一展身手了！"), ch(R("我们一起来战胜它。"), action="611_lets_fight"), ch(R("我们再准备一下吧。"))))
talk["151_611_fightwin"] = xml(cx(PUNCH, R("男子汉是不会失败的。"), ch(R("没错！"), action="610_monster_leave")))
talk["151_612_suolide1"] = xml(cx(SANDFIST, R("你是谁？居然在这里多管闲事！")),
    cx(SANDFIST, R("谁让你出手了！难道你以为我打不过刚才那个家伙？")),
    cx(PUNCH, R("被追赶的当然是弱者，我只是遵守了我的道义！")),
    cx(SANDFIST, R("居然说我是弱者！你敢跟我比一比吗？")),
    cx(SANDFIST, R("好，那我在风暴之眼等着你！")),
    cx(HELLO, R("还真是好心没好报……"), ch(R("看样子只能迎接挑战了。"), action="612_monster_leave")))
talk["151_613_suolide3"] = xml(cx(PUNCH, R("我们来看看谁才是铁铮铮的男子汉吧！")))
talk["152_613_suolide3"] = xml(cx(SANDFIST, R("你终于来了！我等你很久了！")),
    cx(PUNCH, R("我可不怕挑战！"), ch(R("我们一起来战胜它。"), action="613_lets_fight"), ch(R("我们再准备一下吧。"))))
talk["151_613_fightwin"] = xml(cx(PUNCH, R("信心是胜利的最大法宝！"), ch(R("我支持你！"), taskId=613)))
talk["152_614_suolide3"] = xml(cx(SANDFIST, R("我……我居然输了……")),
    cx(PUNCH, R("别难过，一时的输赢并不能说明实力的高低！")),
    cx(SANDFIST, R("你是个好人……不，是个堂堂正正的男子汉！")),
    cx(PUNCH, R("终于有人承认我是男子汉了！"), ch(R("别告诉我这是你第一次听到别人夸你是男子汉……"), nested=[
        cx(SANDFIST, R("我们真是不打不相识，你这个朋友，我交定了！")),
        cx(PUNCH, R("男子汉最爱交朋友了！以后我们就是好朋友！")),
        cx(HELLO, R("和解的还真快……")),
        cx(PUNCH, R("我还会来索里德找你挑战的！现在我得回家了，男子汉不能让家里太担心！")),
        cx(SANDFIST, R("我会等着你来的！"), ch(R("真是美好的结局啊！"), action="614_end"))])))

# ---------------------------------------------------------------- 637 闷闷不乐的法拉帝 (雷鸣大陆, side quest of 2011-12)
# taskext/task637 and taskpanel/tp637; words: 4399's video 闷闷不乐的法拉帝 (video_18336), word for word. In 雷鸣平原
# HELLO comes to congratulate 法拉帝 (154) on its machine, and 法拉帝, whose machine was broken as soon as it was
# made, takes them for the ones who broke it and fights (638, done by the win: the script's fightWithFaladi, 10162,
# Lv70 in the video);
# beaten, it sees they did not, and says sorry (639; the script's action timeLimit tells the step done, ON_CLIENT_STEP).
# The video's button before the fight is too blurred to read: OK. Its reward, 法拉帝亚比蛋 on the panel, is the
# video's 扁扁亚比蛋.
FALADI, THUNDERLION, FLASHSTAR = 154, 157, 158
quest(637, "闷闷不乐的法拉帝", [638, 639], 11, [150], 8, "leiming2", step_types={638: (101, "10162,1")})
starters["637"]["line"] = 2
step_panels(637, [638, 639])
scene_row("leiming2", 637, [638, 639], [637])
_fight638 = cx(FALADI, R("哼！废话少说！接招吧！"), ch(OK, action="fightWithFaladi"))
start["154_637_leiming2"] = xml(cx(FALADI, R("…………")),
    cx(HELLO, R("听说你做出了梦想中的机器，我们来恭喜你啦！")),
    cx(FALADI, R("…………")),
    cx(HELLO, R("真奇怪！大老远跑来跟它道喜，居然连个表情也不给！"), ch(R("是挺奇怪的。"), nested=[
        cx(FALADI, R("我的机器……我的机器……")),
        cx(HELLO, R("嘀嘀咕咕地在说些什么啊……"), ch(R("法拉帝，你怎么啦？"), starterId=637, nested=[
            cx(FALADI, R("我知道了！是你们！一定是你们！")),
            cx(HELLO, R("什么？什么？你到底在自言自语什么啊?")),
            _fight638]))])))
talk["154_638_leiming2"] = xml(_fight638)
talk["154_638_fightFail"] = xml(cx(HELLO, P("好心好意来道喜，结果却莫名其妙的要挨打，只好接招了。"), ch(OK)))
talk["154_639_leiming2"] = xml(cx(FALADI, R("你们这些坏蛋，弄坏了我好不容易做出来的机器，我不会原谅你们的！")),
    cx(HELLO, R("什么？弄坏你的机器？"), ch(R("看来这里面一定有什么误会。"), nested=[
        cx(FALADI, R("我花了几年的心血才做出来的机器……才做好就坏了……")),
        cx(HELLO, R("什么？！居然有人弄坏你花了这么长时间才做出来的东西！")),
        cx(HELLO, R("真是太让人气愤了！这种人无法原谅！"), ch(R("没错！糟蹋别人的心血是不对的！"), nested=[
            cx(FALADI, R("难道……难道不是你们?"), ch(R("我们可不会做出这样的事情。"), nested=[
                cx(FALADI, R("认真想一想，我也觉得应该不是你们弄坏的，我相信你们！")),
                cx(FALADI, R("也许是我不小心弄坏的……")),
                cx(FALADI, R("之前错怪了你，对你大打出手，我要认真地向你道歉！")),
                cx(HELLO, R("哈哈！我的主人可是很宽宏大量的呀！")),
                cx(HELLO, R("我作为双方代表，表示和解成功！"), ch(R("终于解开了误会！这真是太好了！"), action="timeLimit"))]))]))])))

# ---------------------------------------------------------------- 665 谁动了法拉帝的电池装置 (雷鸣大陆, side quest of 2011-12)
# taskext/task665 and taskpanel/tp665 (its steps are 667-673: there is no 666); words: 4399's video 谁动了法拉帝的电池装置
# (video_19505), word for word. 法拉帝's machine parts keep vanishing; footprints point to 雷云狮 (157) in 雷鸣山丘
# (667), who will not own up and fights (668, done by the win: 10153, Lv50 in the video), then tells of the 闪电棒棒糖 it came for and of
# strange 碎屑 (669); back in 雷鸣平原 (670) the 碎屑 are found one by one from the sea side (671: the script's FindRag),
# the loose earth under the machine is dug (671_readytodig) and out comes 闪电星 (158), who fights for its 星星紫菜
# (672, done by the win: 10155, Lv50); it had buried the parts with its 紫菜 hoping they would grow more (673), and gives them back;
# the machine is put together (673_finishmechine). It comes after 闷闷不乐的法拉帝 (RECONSTRUCTED from its words: "怎么又不理人
# 啊！", the third loss of parts).
quest(665, "谁动了法拉帝的电池装置", [667, 668, 669, 670, 671, 672, 673], 11, [637], 8, "leiming2",
      step_types={668: (101, "10153,1"), 672: (101, "10155,1")})
starters["665"]["line"] = 2
step_panels(665, [667, 668, 669, 670, 671, 672, 673])
scene_row("leiming2", 665, [670, 671, 672, 673], [665])
scene_row("leiming3", 665, [667, 668, 669])
_clue665 = [cx(HELLO, R("让HELLO睁大眼睛找找线索。")),
    cx(HELLO, R("主人快看！地上有脚印！"), ch(R("果然！不过是谁的脚印呢？"), nested=[
        cx(FALADI, R("我认得的！这是雷云狮的脚印！")),
        cx(HELLO, R(f"HELLO刚在{O}雷鸣山丘{C}看到雷云狮！HELLO非常生气！一定要去问问它为什么要这么做！"),
           ch(R("好！让我们去找雷云狮问清楚！"), starterId=665))]))]
_lost665 = [cx(FALADI, R("怎么回事……这到底是怎么回事？")),
    cx(FALADI, R("我昨天刚做好的机器零件，居然又消失了！")),
    cx(HELLO, R("什么？！零件消失了？！"), ch(R("难道是有小偷？"), nested=[
        cx(FALADI, R("已经不是第一次了！这已经是第三次丢零件了！"), ch(R("可怜的法拉帝……"), nested=[
            cx(HELLO, R("主人！我们一定要帮助法拉帝！把偷零件的坏蛋给找出来！"), ch(R("对！不能让这事继续下去！"), nested=_clue665))]))]))]
start["154_665_leiming2"] = xml(cx(FALADI, R("…………"), ch(R("你好，法拉帝。"), nested=[
    cx(FALADI, R("…………"), ch(R("怎么又不理人啊！"), nested=_lost665))])))
_fight668 = cx(THUNDERLION, R("什么零件？！别把我说得像个小偷！"), ch(R("知错不改可不是好孩子！"), action="668_readytofightlion"))
talk["157_667_leiming3"] = xml(cx(THUNDERLION, R("今天天气好晴朗！到处都有棒棒糖！")),
    cx(THUNDERLION, R("呀！陌生的人们，你们好啊！"), ch(R("我们可是认得你！"), nested=[
        cx(THUNDERLION, R("是吗？一定是因为我上次得了“第一届雷鸣大陆吃棒棒糖比赛”的冠军所以出名了！")),
        cx(HELLO, R("哼！还在这里装糊涂！快点把法拉帝的机器零件交出来！")),
        cx(THUNDERLION, R("咳咳！你们好像是在对我进行某种人身攻击啊！"), ch(R("交出零件吧，我们会原谅你的！"), nested=[
            cx(THUNDERLION, R("什么零件？！别把我说得像个小偷！"),
               ch(R("知错不改可不是好孩子！"), taskId=667, action="668_readytofightlion"))]))])))
talk["157_668_leiming3"] = xml(_fight668)
talk["157_668_fightlionfail"] = xml(cx(HELLO, P("雷云狮居然不承认自己偷了法拉帝的机器零件，看样子要教训教训它！"), ch(OK)))
talk["157_669_leiming3"] = xml(cx(THUNDERLION, R("你们！你们冤枉我是小偷，还打我！"), ch(R("我们只是想让你把法拉帝的机器零件还回来。"), nested=[
    cx(THUNDERLION, R("什么零件！我根本不知道！")),
    cx(HELLO, R("你！你！我们在法拉帝那里发现了你的脚印，还想抵赖！"), ch(R("对！我们有证据的！"), nested=[
        cx(THUNDERLION, R("什么嘛！法拉帝周围可是有好多好多的闪电棒棒糖的！")),
        cx(THUNDERLION, R("它不吃，难道我还不能过去采几根来吃吗？！")),
        cx(HELLO, R("啊？！不是吧？！你只是去采棒棒糖的？！"), ch(R("难道我们错怪好人了？"), nested=[
            cx(THUNDERLION, R("哼！早就说过不是我了！")),
            cx(THUNDERLION, R("不过我去采棒棒糖的时候有发现一些奇怪的碎屑！也许和这件事有关！")),
            cx(HELLO, R(f"主人！那我们赶紧回{O}雷鸣平原{C}找出那些碎屑吧！"), ch(R("好！我们回去重新观察现场！"), taskId=669))]))]))])))
talk["154_670_leiming2"] = xml(cx(FALADI, R("你们找到雷云狮那家伙了吗?"), ch(R("雷云狮只是过来采闪电棒棒糖的……我们错怪它了。"), nested=[
    cx(FALADI, R("不是雷云狮吗?")),
    cx(FALADI, R("看来的我的零件是找不到了。"), ch(R("不，我们获得了新的线索哦！"), nested=[
        cx(HELLO, R("对啊对啊！雷云狮说这里有奇怪的碎屑，让我们回来看看。")),
        cx(FALADI, R(f"这么说找回零件还是有希望的！我们从{O}海边{C}开始把碎屑一个个地找出来吧。"),
           ch(R("对！一起来找那些碎屑吧！"), taskId=670))]))])))
talk["1_671_afterfind"] = xml(cx(HELLO, R("这些碎屑好奇怪哦！好像还有电的焦味！")),
    cx(FALADI, R("我曾经在哪里见过这个！让我想想……")),
    cx(HELLO, R("咦，怎么感觉电磁装置底下的土松松的?"), ch(R("真奇怪，只有这里土是松的呢！"), nested=[
        cx(HELLO, R("难道土里面有什么东西吗?")),
        cx(HELLO, R("主人，我们把土挖开来看看吧！"), ch(R("好！"), action="671_readytodig"))])))
_star671 = cx(FLASHSTAR, R("不许抢我的星星紫菜！我揍你哦！"),
              ch(R("我没想要这个……哎哟！别电我！我生气啦！"), taskId=671, action="672_readytofightstar"))
talk["1_671_afterdig"] = xml(cx(HELLO, R("吓死HELLO了！你、你、你从哪里冒出来的？！")), _star671)
talk["158_672_leiming2"] = xml(cx(FLASHSTAR, R("不许抢我的星星紫菜！我揍你哦！"),
                                  ch(R("我没想要这个……哎哟！别电我！我生气啦！"), action="672_readytofightstar")))
talk["158_672_fightstarfail"] = xml(cx(HELLO, P("面对着为了保护自己的食物不顾一切打过来的闪电星，只好应战了！"), ch(OK)))
talk["158_673_leiming2"] = xml(cx(FLASHSTAR, R("就算输了我也绝对不把星星紫菜让给你们!"), ch(R("我们根本没想要你的紫菜啊！"), nested=[
    cx(FLASHSTAR, R("真的吗？那我可以把这些吃的带回去了吧?")),
    cx(FALADI, R("等等！为什么这堆星星紫菜会出现在这里?")),
    cx(FALADI, R("闪电星，为什么你又这么及时的出现了呢?"), ch(R("的确，这些都不像是偶然。"), nested=[
        cx(FALADI, R("零件、星星紫菜、还有你！闪电星，能告诉我到底怎么回事吗?"), ch(R("哇，法拉帝突然变得好严肃！"), nested=[
            cx(FLASHSTAR, R("听说法拉帝的电磁装置可以让一点点的星星紫菜变成好多好多的星星紫菜！那它的零件一定也有这种魔力！")),
            cx(FLASHSTAR, R("于是我就拿了几个零件回去和星星紫菜埋在一起！")),
            cx(FLASHSTAR, R("然后又想到，这里有个这么大的机器，一定能比零件变得更多！于是在这里也埋了一堆！"), ch(R("还真是天真又美好的希望啊……"), nested=[
                cx(FALADI, R("哈哈！原来这台机器给你带来了这么美好的希望！不过，我的机器可没有你所希望的那些功能呢。"),
                   ch(R("还是把零件还回来吧，没准法拉帝能为你研究出一个你想要的机器呢！"), nested=[
                    cx(FLASHSTAR, R("唔……")),
                    cx(FLASHSTAR, R("好吧，这就算是我和法拉帝之间的约定吧！一定要做出我想要的机器哦！")),
                    cx(FALADI, R("这个想法不错！我也想试试！"), ch(R("好主意。"), action="673_finishmechine"))]))]))]))]))])))
talk["154_673_afterfinish"] = xml(cx(FALADI, R("太开心了！我的电磁装置终于完成了！谢谢你们！"), ch(R("能帮助你我也很开心呢！"), taskId=673)))

# ---------------------------------------------------------------- 840 欢乐越野 (哈米乐园, daily quest of 2011-12)
# taskext/task840 and taskpanel/tp840: 哈米 in 星星广场 starts it; each of its twenty steps is a 欢乐袜子 its script
# lays in a room (its panel, with the step's 礼物, given by the server: tasks.ts STEP_REWARDS), or a question; 844
# is ten 朵朵兔 (10) beaten (the panel's XX/10), 856 彩虹预言者 in 天空大陆, 860 贝鲁特's question in 亚比研究中心
# (its right answer brings a day's 坐骑体验). Once a day (the end panel: "每天仅有一次欢乐越野的机会"): the server
# lets it start again the next day. 4399's video 奥拉星欢乐越野 (its Christmas version, with 圣诞帽) shows 贝鲁特's
# words and the 欢乐越野 choice; 哈米 and 彩虹预言者 are not in it: their 2013 lines and the quest's button.
HAMI, RAINBOW = 124, 117
_steps840 = list(range(841, 861))
quest(840, "欢乐越野", _steps840, 11, [150], 119, "starsquare", step_types={844: (101, "10,10")})
starters["840"]["line"] = 2
step_panels(840, _steps840)
panels["844"]["cn"] = "mmo.taskpanel.task840.Taskpanel844"
for _scene, _ids in (("aixiscene1", [841]), ("feier1", [842]), ("library", [843, 844, 845]), ("spacetimechallenge", [846]),
                     ("bluesquare", [847]), ("siwude1", [848]), ("woerte3", [849]), ("furnitureshop", [850]), ("suolide4", [851]),
                     ("haiwen5", [852]), ("yishuzhidu1", [853]), ("bite1", [854]), ("maintown1", [855]), ("haiwen1", [856]),
                     ("jungle", [857]), ("temple2", [858]), ("yishuzhidu5", [859]), ("yabistudy", [860])):
    scene_row(_scene, 840, _ids)
start["124_840_starsquare"] = xml(cx(HAMI, D("哈哈，我的魔方迷宫可是超级复杂的！看看你能到达第几宫！"), ch("欢乐越野", starterId=840)))
talk["117_856_haiwen1"] = xml(cx(RAINBOW, D("(*^__^*) 嘻嘻……我知道你的过去和未来，不过，我可不会轻易告诉你哦！"),
                                ch("欢乐越野", action="panel856")))
talk["11_860_yabistudy"] = xml(cx(BERUTE, R("我的能力，是与生俱来的。"), ch(R("欢乐越野"), action="panel860")))

# ---------------------------------------------------------------- 687 我的伙伴烈焰鸟 (费尔区, side quest of 2012, after 苏醒的千年传说)
# taskext/task687 (and taskres/game687, the 烈焰鸟 ride against the 达斯特 ships), taskpanel/tp687 (its 任务简介
# names it 我的伙伴烈焰鸟). Words: 百田's walkthrough 15901 (February 2012) and its screenshots, word for word; the
# lines they do not show are the step's panel text with an OK button. In 火山山口 an egg (the script's Egg, once
# 苏醒的千年传说 is done) hatches into 赤火鸟 (171), which is taken to the 烈焰洞穴 (688); there it and the small 亚比
# go and hide (689); found in 火山山脚 (690: 火丁 10046, 小火炉 10064 and 炎蘑菇 10013 fight when found instead), 菲莉
# (66) wants it, her SR战士 (10328, Lv40 in the walkthrough) is beaten, 烈焰鸟's mother comes and lets it stay if it
# is trained (691); the training, the 达斯特 attack and its evolution (692); the ride against the ships (693).
CHIHUO, FEILI = 171, 66
quest(687, "我的伙伴烈焰鸟", [688, 689, 690, 691, 692, 693], 11, [346], 5, "feier3")
starters["687"]["line"] = 2
step_panels(687, [688, 689, 690, 691, 692, 693])
scene_row("feier3", 687, [688, 690], [687])
scene_row("feier4", 687, [689, 690])
scene_row("feier1", 687, [690])
scene_row("feier2", 687, [690, 691, 692, 693])
_p689 = P("把小烈焰鸟送回烈焰洞穴吧！")
_p690 = P("快把赤火鸟找出来吧！小心它的伙伴哦！他们对你不是很友好呢！")
_p691 = P("菲莉要抢走赤火鸟，快打败她吧！")
_p692 = P("快和赤火鸟一起展开飞行训练吧！")
_p693 = P("骑上烈焰鸟！一起打败达斯特人吧！")
talk["171_688_feier3"] = xml(cx(CHIHUO, R("%&%E%*&……"), ch(R("乖！以后你就跟着我吧！"), nested=[
    cx(HELLO, R("我们把它送到烈焰洞穴那儿去吧！那儿的温度高。"), ch(R("好！我们一起去烈焰洞穴吧！"), taskId=688))])))
talk["171_689_feier4"] = xml(cx(HELLO, _p689, ch(OK, action="689_showGatherMovie")))
talk["1_689_feier4SecondTalk"] = xml(cx(HELLO, R("主人！它说要跟你捉迷藏啊！"),
                                       ch(R("不行！这种小孩子的玩意！"), taskId=689, action="689_showGoOutMovie")))
talk["171_690_feier2Bird"] = xml(cx(HELLO, _p690, ch(OK, action="690_showFeiliMovie")))
# (Her line's answer is not in the screenshot: the line goes on to the next with no button.)
talk["66_690_feier2FeiliTalk"] = xml(cx(FEILI, R("嘿哟哟！好可爱的赤火鸟啊！要不要跟我一起回去啊！"), taskId=690, action="690_showNextTalk"))
talk["66_691_feier2"] = xml(cx(HELLO, _p691, ch(OK, action="691_fight")))
talk["66_691_fightLost"] = xml(cx(HELLO, _p691, ch(OK)))
talk["66_691_fightWin"] = xml(cx(HELLO, _p691, ch(OK, action="691_showFireMovie")))
talk["1_691_birdTalk"] = xml(cx(HELLO, _p691, ch(OK, action="691_showBirdMotherMovie")))
talk["1_691_secondTalk"] = xml(cx(HELLO, R("咦？小烈焰鸟好像不愿意走！说自己长大了，想要和我们在一起呀！"), ch(R("唉……没白养它啊！"), nested=[
    cx(HELLO, R("如果你能训练好小烈焰鸟的话……"), ch(R("行行行！看我把小烈焰鸟训练成第一飞行高手！"), taskId=691, action="691_showFlyMovie"))])))
talk["171_692_feier2"] = xml(cx(HELLO, _p692, ch(OK, action="692_showTraningMovie")))
talk["171_692_feier2secondTalk"] = xml(cx(CHIHUO, R("%&%E%*&……%&%E%*&……"), ch(R("飞得又不好！你高兴个啥？"), action="692_showTraningMovie")))
talk["171_692_feier2thirdTalk"] = xml(cx(HELLO, _p692, ch(OK, action="692_showFlyMovie")))
talk["1_692_feier2FourthTalk"] = xml(cx(HELLO, _p692, ch(OK, action="692_showAirshipMovie")))
talk["1_692_feier2FirthTalk"] = xml(cx(HELLO, _p692, ch(OK, action="692_showCatchMovie")))
talk["171_692_feier2SixthTalk"] = xml(cx(HELLO, _p692, ch(OK, action="692_showEvolutionMovie")))
talk["1_692_feier2SeventhTalk"] = xml(cx(HELLO, R("哇！赤火鸟进化啦！主人！它让你骑上去，用赤火鸟的烈焰，打败达斯特人！"),
                                        ch(R("赤火鸟！好样的！我们一起打败达斯特人！"), taskId=692)))
talk["1_693_feier2"] = xml(cx(HELLO, _p693, ch(OK, action="693_showMotherMovie")))
talk["1_693_feier2SecondTalk"] = xml(cx(HELLO, _p693, ch(OK, taskId=693)))

# ---------------------------------------------------------------- 1000 新春越野 (哈米乐园, daily quest of the 2012 Spring Festival)
# taskext/task1000 and taskpanel/tp1000 (its panels name it 欢乐越野; the 任务 panel and 4399's video 奥拉星新春越野 call
# it 新春越野): as 欢乐越野, a 欢乐红包 for each step in a room the last panel hints at, or an NPC's question (萨鲁奇,
# 哈德, the 亚比研究中心's, 亚瑟, 彩虹预言者), 小南姐姐's 书虫 (a bottle dragged onto it), 布拉德, 普伦博士 and 维克's
# panels, the 剪纸 of the 家具店; each 红包 gives what its panel shows (tasks.ts STEP_REWARDS). Once a day. 哈米, 小南
# 姐姐, 普伦博士, 维克 and 亚瑟 say what the video shows (its "新春越野" choice); 萨鲁奇, 哈德, 布拉德 and 彩虹预言者,
# whom it does not show, their 2013 lines and the quest's button. 1001 is the start's own panel (no step panel).
SALUQI, XIAONAN, HADE2, VICK, BRAD2, PULUN2 = 44, 43, 26, 13, 10, 14
_steps1000 = list(range(1001, 1027))
quest(1000, "新春越野", _steps1000, 11, [150], 119, "starsquare")
starters["1000"]["line"] = 2
step_panels(1000, _steps1000[1:])
for _scene, _ids in (("starsquare", [1001]), ("haiwen1", [1002, 1026]), ("woerte1", [1003]), ("suolide1", [1004]),
                     ("leiming1", [1005]), ("siwude1", [1006]), ("aolatree", [1007]), ("library", [1008, 1021]),
                     ("toolshop", [1009]), ("fastclub", [1010]), ("yabistudy", [1011]), ("volcano", [1012]),
                     ("aquarium", [1013]), ("bluesquare", [1014, 1022]), ("woerte2", [1015]), ("yishuzhidu3", [1016]),
                     ("suolide4", [1017]), ("haiwen5", [1018]), ("helloschool", [1019]), ("maintown1", [1020]),
                     ("furnitureshop", [1023]), ("temple2", [1024]), ("yishuzhidu1", [1025])):
    scene_row(_scene, 1000, _ids, [1000] if _scene == "starsquare" else [])
_xc = R("新春越野")
start["124_1000_starsquare"] = xml(cx(HAMI, R("快去搜集颜色气球来兑奖呀！"), ch(_xc, action="finish1001")))
talk["44_1007_aolatree"] = xml(cx(SALUQI, D("历史是灿烂的银河，我们都是这银河中闪亮的星星。"), ch(_xc, action="panel1007")))
talk["43_1008_library"] = xml(cx(XIAONAN, D("欢迎你们，你有什么烦恼可以向我倾诉哦！"), ch(_xc, nested=[
    cx(XIAONAN, R("最近图书馆有很多书虫，能帮我驱赶一下虫子吗？"), ch(R("我知道了。"), action="clearInsect1008"))])))
talk["26_1010_fastclub"] = xml(cx(HADE2, D("我是属于星际时代的骑士！"), ch(_xc, action="panel1010")))
talk["14_1019_helloschool"] = xml(cx(PULUN2, R("你知道什么才是创造的源泉吗？哈哈，是甜点！"), ch(_xc, action="panel1019")))
talk["13_1020_maintown1"] = xml(cx(VICK, R("青春，要燃烧！激情，要迸发！梦想，要追逐！"), ch(_xc, action="panel1020")))
talk["10_1021_library"] = xml(cx(BRAD2, D("书是人类进步的——电梯！"), ch(_xc, action="panel1021")))
talk["147_1022_bluesquare"] = xml(cx(ARTHUR, ARTHUR_GREETING, ch(_xc, action="panel1022")))
talk["117_1026_haiwen1"] = xml(cx(RAINBOW, D("(*^__^*) 嘻嘻……我知道你的过去和未来，不过，我可不会轻易告诉你哦！"), ch(_xc, action="panel1026")))

# ---------------------------------------------------------------- 1183 浮云兄弟的往事 (艺术之都, side quest of 2012)
# taskext/task1183 and taskpanel/tp1183 (no panel of its own for 1185). Words: 4399's video 浮云兄弟的往事小游戏
# (video_39196), word for word, from 1185 on (it begins there); its caption covers a few glyphs of 赤月's last two
# lines, read as they most likely are. Before it (the start, 1184) and where it shows no words: the 2013 line of 浮云哥哥
# with the quest's button, the step's panel text with an OK button, and wordless talks for the films the video plays
# at once. 浮云哥哥 (269) in 艺术广场 starts it (the film of the past); 浮云弟弟 (268) falls trying to fly (1184);
# HELLO helps him through the barriers (1185, the script's RemoveBarrier); he falls again and 赤月 (245) comes (1186);
# in 艺术长廊 he flies looking at the sunset, the thoughts cleared away (1187, RemoveMind); back in 艺术广场 赤月 tells
# of 炎风 and goes (1188).
FUYUN_DI, FUYUN_GE, CHIYUE = 268, 269, 245
quest(1183, "浮云兄弟的往事", [1184, 1185, 1186, 1187, 1188], 11, [150], 9, "yishuzhidu1")
starters["1183"]["line"] = 2
step_panels(1183, [1184, 1186, 1187, 1188])
scene_row("yishuzhidu1", 1183, [1184, 1185, 1186, 1188], [1183])
scene_row("yishuzhidu3", 1183, [1187])
_p1184 = P("浮云弟弟在艺术之都摔得东倒西歪，怎么回事啊？")
start["269_1183_yishuzhidu1"] = xml(cx(FUYUN_GE, D("照顾弟弟是哥哥的责任，遇到危险时，哥哥一定要挡在弟弟前面。"),
                                     ch("浮云兄弟的往事", action="1184_thePast")))
talk["268_1184_blame"] = xml(cx(HELLO, _p1184, ch(OK, action="1184_toTry")))
talk["1_1184_help"] = xml(cx(HELLO, _p1184, ch(OK, taskId=1184)))
_help1185 = cx(FUYUN_GE, R("好好练习，别想东想西的。"), ch(R("我们会在暗中帮你的，加油！"), action="1185_toHelp"))
talk["269_1185_yishuzhidu1"] = xml(_help1185)
talk["1_1185_helpFailBarrier"] = xml(_help1185)
talk["1_1185_afterHelp"] = xml(cx(HELLO, R("累死HELLO了，这下应该不会掉下来了吧。"),
                                ch(R("呼~累死了，好像情况还不错。"), taskId=1185, action="1185_failAgain")))
talk["268_1186_yishuzhidu1"] = xml(cx(FUYUN_DI, R("我……我没有这个天赋……我驾驭不了云彩……")),
    cx(FUYUN_GE, R("你这个白痴！脑子里都想些什么呢？"), ch(R("唉……真是让人头大啊。"), action="1186_chiYueAppear")))
talk["245_1186_afterChiyueAppear"] = xml(cx(CHIYUE, R("我觉得是哥哥的教法不对，其实弟弟已经很努力了呀！"), ch(R("这个声音……是赤月！"), nested=[
    cx(CHIYUE, R("集中精神这件事情，说起来很容易，但其实做起来有点难。")),
    cx(FUYUN_GE, R("关你什么事？我们兄弟之间的事情轮得到你来说吗？")),
    cx(CHIYUE, R("我好心想来帮助你们罢了，省的弟弟再掉下来摔疼了。")),
    cx(FUYUN_GE, R("这个……那个……好像有人帮也不错……")),
    cx(FUYUN_GE, R("好吧，你说说看。我先声明，我可不一定会接受你的想法啊。"), ch(R("哈哈，哥哥在闹别扭呢"), nested=[
        cx(CHIYUE, R("其实，只要把精神集中在一个东西上，不就好了吗？")),
        cx(CHIYUE, R("天上那么大、那么漂亮的一个夕阳，使劲看着它就好了嘛。"), ch(R("这个想法好，可以试一试耶。"), nested=[
            cx(FUYUN_GE, R("好像……好像是不错，试试就试试吧。")),
            cx(CHIYUE, R("艺术长廊可以更清楚地看到夕阳哦，去那里试试吧！"),
               ch(R("好吧，弟弟要加油哦！"), taskId=1186, action="1186_removeNpc"))]))]))])))
talk["269_1187_yishuzhidu3"] = xml(cx(FUYUN_GE, "", action="1187_tryFly"))
_fly1187 = [cx(FUYUN_GE, R("集中精神！别再摔了！")),
            cx(FUYUN_GE, R("再摔的话，就不理你了！"), ch(R("我们来帮助弟弟过这一关。"), action="1187_removeMind"))]
talk["269_1187_afterTryFly"] = xml(*_fly1187)
talk["268_1187_helpFail"] = xml(cx(FUYUN_DI, "", action="1187_helpFail"))
talk["268_1187_helpSuccess"] = xml(cx(FUYUN_DI, R("哥哥哥哥，我能驾着云彩飞翔啦！")),
    cx(FUYUN_GE, R("(*`__`*) 好样的！"), ch(R("真不容易啊！"), nested=[
        cx(FUYUN_DI, R("咦，赤月啊，我刚好像看到它走回艺术广场了。"), ch(OK, taskId=1187, action="1187_removeNPc"))])))
talk["245_1188_yishuzhidu1"] = xml(cx(CHIYUE, "", action="1188_rememberYanfeng"))
talk["245_1188_toTell"] = xml(cx(CHIYUE, R("炎风……你究竟在哪？"), ch(R("赤月……"), nested=[
    cx(CHIYUE, R("（向浮云兄弟诉说了整个事情的经过……）")),
    cx(FUYUN_DI, R("……炎风，难道就这样消失了吗？")),
    cx(CHIYUE, R("不会的，我一定会把炎风带回来的！")),
    cx(FUYUN_GE, R("……我和弟弟一定帮忙，一有炎风的消息，一定赶快通知你。"),
       ch(R("我们也是！我们都会帮你的，赤月！"), action="1188_chiyueRdyToGo"))])))
talk["245_1188_chiyueGo"] = xml(cx(CHIYUE, R("我要走了，这一路，我都在追寻炎风。")),
    cx(CHIYUE, R("不管在哪里，我都要找到炎风，绝对不放弃的！"), ch(R("赤月，一路小心！"), action="1188_chiyueGo")))
talk["269_1188_helpEnd"] = xml(cx(FUYUN_GE, R("明天，我们一起去找小白玩魔方吧。")),
    cx(FUYUN_DI, R("明天，明天不是要继续练习驾云驾雾吗？")),
    cx(FUYUN_DI, R("真、真的吗？")),
    cx(FUYUN_DI, R("呵呵o(∩_∩)o")),
    cx(HELLO, R("哥哥好像突然懂了点什么呢……"), ch(R("是因为听了炎风和赤月的故事吧才这样吧。"), nested=[
        cx(HELLO, R("HELLO怎么不太明白呢？"),
           ch(R("像你的话HELLO就好，悲欢离合这种事情，还是不要明白的好吧……"), taskId=1188, action="1188_removeNpc"))])))

# ---------------------------------------------------------------- 41 布拉德的求知欲 (图书馆, side quest of 2011)
# Its panels taskpanel/tp41 (its name, its 任务奖励: 1000 / 300 / 60 and a 植物挂画, which the 2013 tables do not have),
# tp42 and tp43 (classes mmo.taskpanel.Tp41 …); no script of it survives: rebuilt (rebuild/src/taskext/task41).
# Words: 4399's walkthrough video of it (the frozen plants picked in 艾夕冰原, 冰河瀑布 and 寒冰矿场, HELLO's word
# when the three are had, 布拉德's thanks); it begins at the plants: 布拉德's start is his 2013 line and the quest's
# button. Step 42 is a 14 step on the three 冰封植物 (8, 9, 10), which 布拉德 takes at 43 (tasks.ts STEP_GIFTS).
quest(41, "布拉德的求知欲", [42, 43], 11, [150], 1, "library", step_types={42: (14, "0|8:1,9:1,10:1")})
starters["41"]["line"] = 2
panels["41"].update({"cn": "mmo.taskpanel.Tp41", "fincn": "mmo.taskpanel.Tp41end"})
panels["42"] = {"cn": "mmo.taskpanel.Tp42", "fn": "taskpanel/tp42"}
panels["43"] = {"cn": "mmo.taskpanel.Tp43", "fn": "taskpanel/tp43"}
scene_row("library", 41, [43], [41])
for _scene in ("aixiscene1", "aixiscene2", "aixiscene3"):
    scene_row(_scene, 41, [42])
start["10_41_library"] = xml(cx(BRAD2, D("书是人类进步的——电梯！"), ch("布拉德的求知欲", starterId=41)))
talk["10_43_library"] = xml(cx(BRAD2, R("非常感谢你小勇士，这是我制作的珍惜植物挂画，送给你做一个小小的纪念。"), ch(R("谢谢。"), taskId=43)))

# ---------------------------------------------------------------- 105 初识异空间 (传送核心, side quest of 2011)
# taskext/task105 (only 米娜's part: Task107Initialler, the 脉冲光刃 shown with showTips) and taskpanel/tp105 (its
# name, steps and 任务奖励 800 / 800 / 60 with the 脉冲光刃). No video of it: 维克's and 米娜's starts are their 2013
# lines with the quest's button, HELLO says the steps' panel texts. 维克 (13) in 传送核心 (106), 米娜 (3) in the 道具店
# gives the 脉冲光刃 (147, the tool the gathering asks for 炎冰: STEP_REWARDS), 炎冰 (38) is gathered in 冰雕广场 (the
# 艾夕冰原 of 2011: its room still has the point, a 14 step on it), back to 维克 (109).
MINA = 3
quest(105, "初识异空间", [106, 107, 108, 109], 11, [150], 1, "maintown1", step_types={108: (14, "0|38:1")})
starters["105"]["line"] = 2
step_panels(105, [106, 107, 108, 109])
scene_row("maintown1", 105, [106, 109], [105])
scene_row("toolshop", 105, [107])
scene_row("aixiscene1", 105, [108])
_vick105 = D("维克的礼箱已经消失好久了，可能是亚特兰蒂斯的阴谋……")
_mina105 = D("道具让一切变得简单容易，创造让道具变得美妙神奇！")
start["13_105_maintown1"] = xml(cx(VICK, _vick105, ch("初识异空间", starterId=105)))
talk["13_106_maintown1"] = xml(cx(VICK, _vick105, ch("初识异空间", nested=[
    cx(HELLO, P("去流星大陆的道具店里找米娜姐姐领取脉冲光刃吧！"), ch(OK, taskId=106))])))
talk["3_107_toolshop"] = xml(cx(MINA, _mina105, ch("初识异空间", action="107_doMyCustom")))
talk["3_107_getCard"] = xml(cx(MINA, _mina105, ch("初识异空间", action="107_get_card")))
talk["3_107_onget"] = xml(cx(HELLO, P("到艾夕区的艾夕冰原采集炎冰吧！"), ch(OK, taskId=107)))
talk["13_109_maintown1"] = xml(cx(VICK, _vick105, ch("初识异空间", taskId=109)))

# ================================================================ the quests no video shows (December 2026)
# Their scripts (taskext/task<id>) and panels (taskpanel/tp<id>) are era files; no walkthrough video of them was found.
# Their words: the panels' step texts (P) with an OK button, and the NPCs' own lines of the 2013 data (D) with the
# quest's name as the button, as for 初识异空间 above.

# ---------------------------------------------------------------- 贝鲁特's lessons (亚比研究中心, guide quests of 2011–12)
# taskext/task696, task718, task720, task1351: 贝鲁特 (11) starts each once one has a 亚比 of the level the script asks
# (85, 90, 65, 20; "petlevelnotenough" else: his own line, the refusal's words are lost), then a film of the lesson
# (yabiclassroom/studyyabilearning, studyyabicharacter, studyyabigift, studyskillwakeup) ends the step: those films are
# lost, so the step ends at HELLO's line. 亚比性格's second step (723) is the script's own film of the 亚比图鉴 (YaBiBookMovie).
_berute = D("亚比的潜力无穷大，只有方法得当，可以引发奇迹。")
for _q, _s, _name, _p in [(696, 697, "亚比学习力", "快去问问贝鲁特亚比学习力是什么。"),
                          (720, 721, "亚比天赋", "去问问贝鲁特关于亚比天赋的事情吧！"),
                          (1351, 1352, "技能唤醒", "如何帮助亚比唤醒技能呢？快去问问亚比研究中心的贝鲁特吧！")]:
    quest(_q, _name, [_s], 11, [150], 1, "yabistudy")
    starters[str(_q)]["line"] = 2
    step_panels(_q, [_s])
    scene_row("yabistudy", _q, [_s], [_q])
    start[f"11_{_q}_yabistudy"] = xml(cx(BERUTE, _berute, ch(_name, action=f"{_q}_starter")))
    talk[f"11_{_q}_petlevelnotenough"] = xml(cx(BERUTE, _berute))
    talk[f"11_{_s}_yabistudy"] = xml(cx(HELLO, P(_p), ch(OK, taskId=_s)))
quest(718, "亚比性格", [719, 723], 11, [150], 1, "yabistudy")
starters["718"]["line"] = 2
step_panels(718, [719])
scene_row("yabistudy", 718, [719, 723], [718])
start["11_718_yabistudy"] = xml(cx(BERUTE, _berute, ch("亚比性格", action="718_starter")))
talk["11_718_petlevelnotenough"] = xml(cx(BERUTE, _berute))
talk["11_719_yabistudy"] = xml(cx(HELLO, P("亚比性格中究竟藏有怎样的秘密呢？快去问问贝鲁特吧！"), ch(OK, taskId=719, action="723_isshowtime")))
talk["11_723_yabistudy"] = xml(cx(BERUTE, _berute, ch("亚比性格", taskId=723)))

# ---------------------------------------------------------------- 433 亚比收集计划 (亚比研究中心, 2011)
# taskext/task433 (Task434Initialler: 贝鲁特's "11_434_ok" lights the 电子展示柜) and taskpanel/tp433. The 2014 room has
# no 展示柜: the light stands where the script puts it, and a click on it opens the 亚比图鉴 and ends 436 (REBUILT
# script, RECONSTRUCTED: what the 展示柜 showed). Steps: 贝鲁特 (434), the 展示柜 (436), back to 贝鲁特 (435).
quest(433, "亚比收集计划", [434, 436, 435], 11, [150], 1, "yabistudy")
starters["433"]["line"] = 2
step_panels(433, [434, 435, 436])
scene_row("yabistudy", 433, [434, 435, 436], [433])
start["11_433_yabistudy"] = xml(cx(BERUTE, _berute, ch("亚比收集计划", starterId=433)))
talk["11_434_yabistudy"] = xml(cx(BERUTE, _berute, ch("亚比收集计划", nested=[
    cx(HELLO, P("快打开亚比研究中心的电子展示柜看看吧！"), ch(OK, taskId=434, action="11_434_ok"))])))
talk["11_435_yabistudy"] = xml(cx(BERUTE, _berute, ch("亚比收集计划", taskId=435)))

# ---------------------------------------------------------------- 204 时空隧道 (传送核心, 2011)
# taskext/task204 (Task206Initialler: entering 时空隧道 ends 206; Task208Initialler: on the tunnel's first floor HELLO's
# "1_2080_spacetimefb", and a battle won there HELLO's "1_208_spacetimefb") and taskpanel/tp204. The 2013 floors are the
# rooms spacetimefb1 and spacetimefb2 (the script asked for "spacetimefb"): the REBUILT script takes both. Steps: 维克
# (205), the tunnel (206), a battle won on its first floor (207), 维克 told (208).
VICK = 13
quest(204, "时空隧道", [205, 206, 207, 208], 11, [150], 1, "maintown1")
starters["204"]["line"] = 2
step_panels(204, [205, 206])
panels["207"] = panels["206"]
panels["208"] = panels["206"]
scene_row("maintown1", 204, [205, 208], [204])
scene_row("spacetime", 204, [206])
scene_row("spacetimefb1", 204, [207, 208])
scene_row("spacetimefb2", 204, [207, 208])
_vick = D("维克的礼箱已经消失好久了，可能是亚特兰蒂斯的阴谋……")
start["13_204_maintown1"] = xml(cx(VICK, _vick, ch("时空隧道", starterId=204)))
talk["13_205_maintown1"] = xml(cx(VICK, _vick, ch("时空隧道", nested=[
    cx(HELLO, P("打败隧道中的第一只亚比，取得隧道内部的信息后，到传送核心向维克汇报。"), ch(OK, taskId=205, nextScene="spacetime"))])))
# The first floor's line on entering asks for a battle; the line after one won ends 207 (its key names 208, as the script has it).
talk["1_2080_spacetimefb"] = xml(cx(HELLO, P("打败隧道中的第一只亚比，取得隧道内部的信息后，到传送核心向维克汇报。"), ch(OK)))
talk["1_208_spacetimefb"] = xml(cx(HELLO, P("打败隧道中的第一只亚比，取得隧道内部的信息后，到传送核心向维克汇报。"), ch(OK, taskId=207)))
talk["13_208_maintown1"] = xml(cx(VICK, _vick, ch("时空隧道", taskId=208)))

# ---------------------------------------------------------------- 1279 亚比精英赛 (战斗星域, 2012)
# taskext/task1279 (Task1280Initialler: entering a room while 1280 is being done plays its film, EnterMovie, and ends the
# step) and taskpanel/tp1279 (no 任务奖励: "还有神秘亚比和精英腰带等你拿", the 精英赛's own). 日耀 (99) stood in 战斗星域,
# whose hub of 2012 is lost: he stands in 试炼平台 (RECONSTRUCTED place). The film plays as 亚比精英赛场 is entered.
RIYAO = 99
quest(1279, "亚比精英赛", [1280], 11, [150], 1, "spacetimechallenge2")
starters["1279"]["line"] = 2
step_panels(1279, [1280])
scene_row("outstandingyabiarena", 1279, [1280])
_riyao = D("这里是勇士们磨练战技的殿堂，你也想要在此一展身手么？")
start["99_1279_spacetimechallenge2"] = xml(cx(RIYAO, _riyao, ch("亚比精英赛", starterId=1279, nested=[
    cx(HELLO, P("快去精英赛场查看赛事吧！"), ch(OK, nextScene="outstandingyabiarena"))])))

# ---------------------------------------------------------------- 211 勇士羽翼 (流星购物街 潮流前线, 2010–11)
# taskext/task211 (Task213Initialler: 依依's "212_find" puts two lights in the shop, and when both are clicked the wing
# shows; a click on it ends 213 and opens 依依's "31_214_clothesshop". Task214Initialler: her "214_finish" points at the
# 信息卡 button and waits for it to be clicked (NewbieEvent.ON_CLICK_USERCARD, which the REBUILT control bar sends);
# Task215Initialler: wearing the 黄金羽翼 (clothes 97) ends 215) and taskpanel/tp211. The wing is given at 213
# (STEP_REWARDS) so it can be worn.
YIYI = 31
quest(211, "勇士羽翼", [212, 213, 214, 215], 11, [150], 1, "clothesshop")
starters["211"]["line"] = 2
step_panels(211, [212, 213, 214, 215])
scene_row("clothesshop", 211, [212, 213, 214, 215], [211])
_yiyi = D("亲，我的服装是不是很漂亮呢？随便挑，还包邮哦！")
start["31_211_clothesshop"] = xml(cx(YIYI, _yiyi, ch("勇士羽翼", starterId=211)))
talk["31_212_clothesshop"] = xml(cx(YIYI, _yiyi, ch("勇士羽翼", nested=[
    cx(HELLO, P("也许羽翼就在潮流前线里，找找看！要留意发出光芒的地方哦！"), ch(OK, taskId=212, action="212_find"))])))
talk["31_214_clothesshop"] = xml(cx(YIYI, _yiyi, ch("勇士羽翼", nested=[
    cx(HELLO, P("装扮完黄金羽翼就去找依依吧！"), ch(OK, action="214_finish"))])))
talk["31_215_clothesshop"] = xml(cx(HELLO, P("装扮完黄金羽翼就去找依依吧！"), ch(OK)))

# ---------------------------------------------------------------- 绯雪 and the 爱心天使协会 (HELLO学院, autumn 2011)
# Three quests after the 奥拉大战: taskext/task1047, task1072, task1052 and their panels. 绯雪 (42) stood in HELLO学院,
# where the scripts act; the later table has her only in the 爱心天使协会 (loveassociation), so she stands in HELLO学院
# as a task NPC (tools/data/scene-npcs-2012.json). Her line is the 2013 one (she speaks of the 协会 before 1047 has
# made it). RECONSTRUCTED: the order (1072 and 1052 after 1047, whose poster calls for the 协会's members).
FEIXUE = 42
_feixue = D("这里是爱心天使协会，小奥拉，你愿意贡献一份爱心吗？")
# 1047 绯雪的烦恼: her talk plays the film of the rescue (Rescue1_1048), her talk after it the second (Rescue2_1048),
# and her talk after that ends 1048 and opens the poster (Poster_1049: background, six decorations and four words
# dragged on, then 完成), whose closing ends 1049.
quest(1047, "绯雪的烦恼", [1048, 1049], 11, [150], 1, "helloschool")
starters["1047"]["line"] = 2
step_panels(1047, [1048, 1049])
scene_row("helloschool", 1047, [1048, 1049], [1047])
_p1048 = P("奥拉大战后，绯雪姐姐好像在为什么事情而烦恼呢！你愿意帮助绯雪姐姐解决她的困难吗？快去HELLO学院看看吧！")
_p1049 = P("帮助绯雪姐姐一起制作出宣传海报吧！")
start["42_1047_helloschool"] = xml(cx(FEIXUE, _feixue, ch("绯雪的烦恼", starterId=1047)))
talk["42_1048_helloschool"] = xml(cx(FEIXUE, _feixue, ch("绯雪的烦恼", action="1048_rescue1")))
talk["42_1048_rescue1"] = xml(cx(FEIXUE, _feixue, ch("绯雪的烦恼", action="1048_rescue2")))
talk["42_1048_rescue2"] = xml(cx(FEIXUE, _feixue, ch("绯雪的烦恼", nested=[
    cx(HELLO, _p1049, ch(OK, taskId=1048, action="1049_poster"))])))
talk["42_1049_helloschool"] = xml(cx(FEIXUE, _feixue, ch("绯雪的烦恼", nested=[cx(HELLO, _p1049, ch(OK, action="1049_poster"))])))
# 1072 爱心天使协会: her talk plays the 协会's introduction (Introduce_1073, paged by its 下一页), her talk after it the
# film PinkRabbit_1073 (after which she stands at 700,200, as the script puts her), and her talk after that ends 1073
# and gives the errand (her "notice"); 萨鲁奇 (44) in 奥拉之树, 维克 (13) at the 传送核心 and 芭芭拉 (35) in 流星大陆 are
# told in turn (each talk sends one on to the next room, as the script's jumps do), and she is told at last (1084).
quest(1072, "爱心天使协会", [1073, 1074, 1075, 1076, 1084], 11, [1047], 1, "helloschool")
starters["1072"]["line"] = 2
step_panels(1072, [1073])
for _s in (1074, 1075, 1076, 1084):
    panels[str(_s)] = {"cn": f"mmo.taskpanel.task1072.TaskPanel{_s}", "fn": "taskpanel/tp1072"}
scene_row("helloschool", 1072, [1073, 1074, 1084], [1072])
scene_row("aolatree", 1072, [1074])
scene_row("maintown1", 1072, [1075])
scene_row("starland", 1072, [1076])
_p1074 = P("把爱心天使协会成立的事情告诉奥拉之树的萨鲁奇，传送核心的异星使者维克和流星大陆的芭芭拉，传话完成后记得回去告诉绯雪哦！")
start["42_1072_helloschool"] = xml(cx(FEIXUE, _feixue, ch("爱心天使协会", starterId=1072)))
talk["42_1073_helloschool"] = xml(cx(FEIXUE, _feixue, ch("爱心天使协会", action="1073_introduce")))
talk["42_1073_introduce"] = xml(cx(FEIXUE, _feixue, ch("爱心天使协会", action="1073_pinkrabbit")))
talk["42_1073_pinkrabbit"] = xml(cx(FEIXUE, _feixue, ch("爱心天使协会", taskId=1073, action="1074_gettask")))
talk["42_1074_notice"] = xml(cx(HELLO, _p1074, ch(OK, action="1074_jumpaolatree")))
talk["42_1074_helloschool"] = xml(cx(HELLO, _p1074, ch(OK, action="1074_jumpaolatree")))
talk["44_1074_aolatree"] = xml(cx(44, D("历史是灿烂的银河，我们都是这银河中闪亮的星星。"),
                                  ch("爱心天使协会", taskId=1074, action="1075_jumpmaintown1")))
talk["13_1075_maintown1"] = xml(cx(VICK, _vick, ch("爱心天使协会", taskId=1075, action="1076_jumpstarland")))
talk["35_1076_starland"] = xml(cx(35, D("我是消息最灵通的播报员芭芭拉，小奥拉记得多留意我在周刊上的报道哦！"),
                                  ch("爱心天使协会", taskId=1076, action="1076_jumphelloschool")))
talk["42_1084_helloschool"] = xml(cx(FEIXUE, _feixue, ch("爱心天使协会", taskId=1084)))
# 1052 受伤的小亚比: taken from her, its first step ends at once (Task1053Initialler) and one is sent to 索里德, where
# 沙克 (215) asks for one's name for his 种树 (SignNamePanel; 沙克's "secondTalk" after it ends 1054).
quest(1052, "受伤的小亚比", [1053, 1054], 11, [1047], 1, "helloschool")
starters["1052"]["line"] = 2
step_panels(1052, [1053, 1054])
scene_row("helloschool", 1052, [1053], [1052])
scene_row("suolide1", 1052, [1054])
_shake = D("希望索里德有一天能变成树的海洋！")
start["42_1052_helloschool"] = xml(cx(FEIXUE, _feixue, ch("受伤的小亚比", nested=[
    cx(HELLO, P("最近绯雪的爱心天使协会接收了很多受伤的小亚比，怎么突然有这么多小亚比受伤了呢？快去HELLO学院看看那吧！"),
       ch(OK, starterId=1052))])))
talk["215_1054_suolide1"] = xml(cx(215, _shake, ch("受伤的小亚比", nested=[
    cx(HELLO, P("告诉沙克你要加入它的种树活动吧。"), ch(OK, action="1054_signName"))])))
talk["215_1054_secondTalk"] = xml(cx(215, _shake, ch("受伤的小亚比", taskId=1054)))

# ---------------------------------------------------------------- 882 库多兽抓鱼 (艾夕冰原, 2011)
# taskext/task882 (Task883Initialler, aixiscene1): 朵朵兔 (213) starts it; 库多兽 (212) is asked ("goto884" opens his
# talk of 884), two films of the night's fishing (Movie884_1, Movie884_2: "movie884_1", "movie884_2", HELLO's
# "aftermovie884_2" after the second, whose "goto885" brings the three back and opens 朵朵兔's talk of 885), and
# 朵朵兔's caviar (CavPanel: the sun, the fish, three 鱼子 and the 碰: "showCav"), after which 绅士企鹅 (214) speaks
# (the script names that talk 214_886_aftermakecaviarshow) and 885 ends. The three stand where the later table has them.
DUODUO, KUDUO, PENGUIN = 213, 212, 214
_duoduo = D("艾夕冰原是我的故乡哦！")
_kuduo = D("我最喜欢吃鱼了！")
quest(882, "库多兽抓鱼", [883, 884, 885], 11, [150], 1, "aixiscene1")
starters["882"]["line"] = 2
step_panels(882, [883, 884, 885])
scene_row("aixiscene1", 882, [883, 884, 885], [882])
start["213_882_aixiscene1"] = xml(cx(DUODUO, _duoduo, ch("库多兽抓鱼", starterId=882)))
talk["212_883_aixiscene1"] = xml(cx(KUDUO, _kuduo, ch("库多兽抓鱼", nested=[
    cx(HELLO, P("问问库多兽对晚上的行动有什么想法。"), ch(OK, taskId=883, action="goto884"))])))
talk["212_884_aixiscene1"] = xml(cx(KUDUO, _kuduo, ch("库多兽抓鱼", action="movie884_1")))
talk["212_884_aftermovie884_1"] = xml(cx(KUDUO, _kuduo, ch("库多兽抓鱼", action="movie884_2")))
talk["1_884_aftermovie884_2"] = xml(cx(HELLO, P("朵朵兔好像知道怎么制作鱼子酱，问问它吧。"), ch(OK, taskId=884, action="goto885")))
talk["213_885_aixiscene1"] = xml(cx(DUODUO, _duoduo, ch("库多兽抓鱼", action="showCav")))
talk["214_886_aftermakecaviarshow"] = xml(cx(PENGUIN, D("为什么在晚上总会有人撞到我身上？"), ch("库多兽抓鱼", taskId=885)))

# ---------------------------------------------------------------- 886 沙克种树 (索里德, 2011)
# taskext/task886: Task888initialler (suolide2, 流沙区域: 沙克 (215) away while 888 is done and back at 200,280 from 936
# on; "endMovie887", the growing tree "890_growtree" (GrowTree, then SingleTree and HELLO's "aftergrowtreeshow" of 933),
# "movie890" (震天石人 (216) comes: his "aftermovie890"), "891_fight" (task 亚比 10036, 震天石人: a win ends 891 and
# opens his talk of 892, a loss his "lose"), "movie892" (沙克's "aftermovie892")), Task889Initialler (suolide4: the leaf
# of 935, "888_leaf", LeafShow, after which 沙克 stands at 602,335 and HELLO says "afterleafshow"; "movie888", after
# which the paper of 936 lies there (PaperShow, HELLO's "afterpapershow"); "endMovie888") and Task887Initialler
# (suolide1: 鲁阿鲁's "movie889", HELLO's "aftermovie889", "endMovie889"). Its panel has the texts of 887–892; 933, 935
# and 936 are steps of the scripts only (their panel is 890's and 888's). RECONSTRUCTED: the steps' order (887, 888,
# 935, 936, 889, 890, 933, 891, 892, as the scripts' rooms and states have them) and the start at 沙克 in 流沙区域.
SHAKE, ROCKMAN, LUALU = 215, 216, 23
_p887 = P("沙克好像晕倒了，赶紧过去瞧瞧吧。")
_p888 = P("带沙克来到新世界了，不知道沙克有没有好点。")
_p889 = P("鲁阿鲁好像知道些什么，去问问它吧。")
_p890 = P("沙克在流沙区域种树，快去帮帮它吧。")
_p891 = P("震天石人欺人太甚，好好教训一下它吧。")
_p892 = P("震天石人似乎对你怀恨在心。")
_rockman = D("我一锤下来,索里德都要抖三抖！")
quest(886, "沙克种树", [887, 888, 935, 936, 889, 890, 933, 891, 892], 11, [150], 1, "suolide2")
starters["886"]["line"] = 2
step_panels(886, [887, 888, 889, 890, 891, 892])
panels["935"] = panels["888"]
panels["936"] = panels["888"]
panels["933"] = panels["890"]
scene_row("suolide2", 886, [887, 888, 936, 889, 890, 933, 891, 892], [886])
scene_row("suolide4", 886, [888, 935, 936])
scene_row("suolide1", 886, [889])
start["215_886_suolide2"] = xml(cx(SHAKE, _shake, ch("沙克种树", starterId=886, nested=[cx(HELLO, _p887, ch(OK))])))
talk["215_887_suolide2"] = xml(cx(HELLO, _p888, ch(OK, taskId=887, action="endMovie887")))
talk["215_888_suolide4"] = xml(cx(SHAKE, _shake, ch("沙克种树", taskId=888, action="888_leaf")))
talk["1_935_afterleafshow"] = xml(cx(HELLO, _p888, ch(OK)))
talk["215_935_suolide4"] = xml(cx(SHAKE, _shake, ch("沙克种树", action="movie888")))
talk["1_935_aftermovie888"] = xml(cx(HELLO, _p888, ch(OK, taskId=935)))
talk["1_936_afterpapershow"] = xml(cx(HELLO, _p889, ch(OK, taskId=936, action="endMovie888")))
talk["23_889_suolide1"] = xml(cx(LUALU, D("小奥拉，欢迎来到索里德。"), ch("沙克种树", action="movie889")))
talk["1_889_aftermovie889"] = xml(cx(HELLO, _p890, ch(OK, taskId=889, action="endMovie889")))
talk["215_890_suolide2"] = xml(cx(SHAKE, _shake, ch("沙克种树", taskId=890, action="890_growtree")))
talk["1_933_aftergrowtreeshow"] = xml(cx(HELLO, _p890, ch(OK, taskId=933, action="movie890")))
talk["216_890_aftermovie890"] = xml(cx(ROCKMAN, _rockman, ch("沙克种树", nested=[cx(HELLO, _p891, ch(OK, action="891_fight"))])))
talk["216_891_suolide2"] = xml(cx(ROCKMAN, _rockman, ch("沙克种树", nested=[cx(HELLO, _p891, ch(OK, action="891_fight"))])))
talk["216_891_lose"] = xml(cx(ROCKMAN, _rockman, ch(OK)))
talk["216_892_suolide2"] = xml(cx(HELLO, _p892, ch(OK, action="movie892")))
talk["215_892_aftermovie892"] = xml(cx(SHAKE, _shake, ch("沙克种树", taskId=892)))

# ---------------------------------------------------------------- 710 马赫的战备材料 (蓝宝石广场, 2011)
# taskext/task710 (Task710Initialler: 马赫's "isvip" opens his "isvip" talk for a 蓝宝骑士 (MemberManager.isMember), his
# "notvip" else) and taskpanel/tp710 (its step panel task710.Taskpanel712 counts 炎冰 38, 金砂 41 and 硬树胶 85 in the
# bag: 100, 100 and 30, gathered in 艾夕区, 索里德区 and 思伍德区; its 713 shows all three 完成). So 712 is an item step
# whose things are taken when they are all in the bag (14 "1|…"), and 马赫 (172) is told (713). The words of his
# refusal to one not a 蓝宝骑士 are lost: he says his line.
MACH = 172
_mach = D("蓝宝骑士拥有的不只是勇气，还有过人的智慧！")
quest(710, "马赫的战备材料", [712, 713], 11, [150], 1, "bluesquare", step_types={712: (14, "1|38:100,41:100,85:30")})
starters["710"]["line"] = 2
panels["712"] = {"cn": "mmo.taskpanel.task710.Taskpanel712", "fn": "taskpanel/tp710"}
step_panels(710, [713])
scene_row("bluesquare", 710, [712, 713], [710])
start["172_710_bluesquare"] = xml(cx(MACH, _mach, ch("马赫的战备材料", action="isvip")))
talk["172_710_isvip"] = xml(cx(MACH, _mach, ch("马赫的战备材料", starterId=710, nested=[
    cx(HELLO, P("去采集战备计划所必须的材料吧。"), ch(OK))])))
talk["172_710_notvip"] = xml(cx(MACH, _mach, ch(OK)))
talk["172_713_bluesquare"] = xml(cx(MACH, _mach, ch("马赫的战备材料", taskId=713)))

# ---------------------------------------------------------------- 902 海底世界 (沃尔特, 2011)
# taskext/task902: Task903Initialler (woerte1: the old submarine (SubmarineLocation, a 问号 on it until 903 is done) is
# clicked: the quest starts (ON_CLIENT_START) and HELLO speaks; his "903_submarine" plays its film (Submarine), after
# which HELLO's "aftersubmarineshow"; "903_remind" a pointer (Remind2)), Task904initialler (woerte2, 水上都市: while
# 904 is done, the phone rings and 水冻宝宝 (217) comes (AppearMC), standing at 183,351; "904_remind" a pointer
# (Remind3)) and Task905initialler (woerte1: "905_repair", the submarine scrubbed clean (CleanMC), 水冻宝宝's
# "afterrepairshow"; "905_seabed", the film of the sea floor (View), HELLO's "afterseabedshow").
SHUIDONG = 217
_shuidong = D("我想游泳，可是我的大帽子总是让我浮在水面。")
_p903 = P("回音海岸有一艘破旧的潜水艇，上面好像刻着主人的名字。")
_p904 = P("当水上都市电话铃响的时候，水冻宝宝就会出现。")
_p905 = P("去回音海岸修理水冻宝宝的潜水艇。")
quest(902, "海底世界", [903, 904, 905], 11, [150], 1, "woerte1")
starters["902"]["line"] = 2
step_panels(902, [903, 904, 905])
scene_row("woerte1", 902, [903, 905], [902])
scene_row("woerte2", 902, [904])
talk["1_903_woerte1"] = xml(cx(HELLO, _p903, ch(OK, action="903_submarine")))
talk["1_903_aftersubmarineshow"] = xml(cx(HELLO, _p904, ch(OK, taskId=903, action="903_remind")))
talk["217_904_woerte2"] = xml(cx(SHUIDONG, _shuidong, ch("海底世界", nested=[cx(HELLO, _p905, ch(OK, taskId=904, action="904_remind"))])))
talk["217_905_woerte1"] = xml(cx(SHUIDONG, _shuidong, ch("海底世界", action="905_repair")))
talk["217_905_afterrepairshow"] = xml(cx(SHUIDONG, _shuidong, ch("海底世界", action="905_seabed")))
talk["1_905_afterseabedshow"] = xml(cx(HELLO, _p905, ch(OK, taskId=905)))

# ---------------------------------------------------------------- 1174 愚人派对 (流星大陆, April 2012)
# taskext/task1174: 芭芭拉 (35) in 流星大陆 ("35_1174_showNextTalk", "35_1175_showOtherTalk": her talks of 1175, then
# "secondTalk"); 依依 (31) in 潮流前线 ("31_1176_faceAction": the face put together, CombineFace, after which her
# "secondTalk"; "31_1176_showNextTalk": the 奇怪的发型 (347) shown, HELLO's 1177); 米娜 (3) in the 道具店
# ("3_1179_checkItem": her "firstTalk" until one has 雪盐 83, 魔化铜 84 and 硬树胶 85, five each, as its panel counts,
# her "secondTalk" then; "3_1179_showNextTalk": the 奇怪的脸型 (348), her 1180); 安娜 (32) in the 家具店
# ("32_1181_boxAction": the box put together, CombineBox, her "secondTalk"; "32_1181_showNextTalk": the 奇怪的左耳
# and 右耳 (349, 350), HELLO's 1182; "1_1182_showNextAction": the pieces pinned together, PinMovie, and her 1189:
# the 捣蛋鬼 is 哈鲁达, as the end panel says). The pieces are given at the steps that show them (STEP_REWARDS); the
# materials are not taken (whether 米娜 kept them is lost).
YIYI_, MINA, ANNA, BABALA = 31, 3, 32, 35
_babala = D("我是消息最灵通的播报员芭芭拉，小奥拉记得多留意我在周刊上的报道哦！")
_mina = D("道具让一切变得简单容易，创造让道具变得美妙神奇！")
_anna = D("嘿哟！欢迎光临家具店，天天都是特价日哦！")
quest(1174, "愚人派对", [1175, 1176, 1177, 1178, 1179, 1180, 1181, 1182, 1189], 11, [150], 1, "starland")
starters["1174"]["line"] = 2
panels["1174"].update({"cn": "mmo.taskpanel.task1174.Task1174", "fincn": "mmo.taskpanel.task1174.Task1174End"})
for _s in (1175, 1176, 1177, 1178, 1179, 1180, 1181, 1182, 1189):
    panels[str(_s)] = {"cn": f"mmo.taskpanel.task1174.Task{_s}", "fn": "taskpanel/tp1174"}
scene_row("starland", 1174, [1175], [1174])
scene_row("clothesshop", 1174, [1176, 1177])
scene_row("toolshop", 1174, [1178, 1179, 1180])
scene_row("furnitureshop", 1174, [1181, 1182, 1189])
_p1176 = P("去潮流前线的依依那里看看。")
_p1178 = P("去道具店的米娜那里看看。")
_p1179 = P("帮道具店的米娜收集她需要的材料。")
_p1181 = P("去家具店的安娜那里看看。")
start["35_1174_starland"] = xml(cx(BABALA, _babala, ch("愚人派对", starterId=1174, action="35_1174_showNextTalk")))
talk["35_1175_starland"] = xml(cx(BABALA, _babala, ch("愚人派对", action="35_1175_showOtherTalk")))
talk["35_1175_secondTalk"] = xml(cx(HELLO, _p1176, ch(OK, taskId=1175)))
talk["31_1176_clothesshop"] = xml(cx(YIYI_, _yiyi, ch("愚人派对", action="31_1176_faceAction")))
talk["31_1176_secondTalk"] = xml(cx(YIYI_, _yiyi, ch("愚人派对", taskId=1176, action="31_1176_showNextTalk")))
talk["1_1177_clothesshop"] = xml(cx(HELLO, _p1178, ch(OK, taskId=1177)))
talk["3_1178_toolshop"] = xml(cx(MINA, _mina, ch("愚人派对", nested=[cx(HELLO, _p1179, ch(OK, taskId=1178))])))
talk["3_1179_toolshop"] = xml(cx(MINA, _mina, ch("愚人派对", action="3_1179_checkItem")))
talk["3_1179_firstTalk"] = xml(cx(HELLO, _p1179, ch(OK)))
talk["3_1179_secondTalk"] = xml(cx(MINA, _mina, ch("愚人派对", taskId=1179, action="3_1179_showNextTalk")))
talk["3_1180_toolshop"] = xml(cx(HELLO, _p1181, ch(OK, taskId=1180)))
talk["32_1181_furnitureshop"] = xml(cx(ANNA, _anna, ch("愚人派对", action="32_1181_boxAction")))
talk["32_1181_secondTalk"] = xml(cx(ANNA, _anna, ch("愚人派对", taskId=1181, action="32_1181_showNextTalk")))
talk["1_1182_furnitureshop"] = xml(cx(HELLO, _p1181, ch(OK, taskId=1182, action="1_1182_showNextAction")))
talk["32_1189_furnitureshop"] = xml(cx(ANNA, _anna, ch("愚人派对", taskId=1189)))

# ---------------------------------------------------------------- 咪卡 and her 小动物 (生态园, summer 2012)
# Three quests of taskext/task1648, task1684 and task1691 with their panels (whose titles name them: 失踪的小动物,
# 危险动物入侵？ and 神奇的小动物, as the panels' own pictures have them). 咪卡 is 400 in 生态园 and 404 where the
# scripts take her (道具店, 奥拉之树, 太空港: the later table has her there); her line is 400's. A talk whose key the
# script names "<key>_end" or "<key>end" plays the film that follows it (the 2012 talks sent that action at their
# end). RECONSTRUCTED: the order (1684 after 1648, 1691 after 1684).
MIKA, MIKA_, HALUDA, SALUQI, DUODUO_ = 400, 404, 8, 44, 213
_mika = D("有爱的小奥拉，快加入我们吧！")
_haluda = D("哈哈，我就是伟大的哈鲁达大人！")
_saluqi = D("历史是灿烂的银河，我们都是这银河中闪亮的星星。")
# 1648 失踪的小动物: 咪卡 cries in 生态园 ("toolshop_goto"); in the 道具店 the 招财猫 lies broken and 小白's footprints
# lead on: 米娜's talk opens the cat to be put together (FixCatPanel, eight pieces dragged on; then her talk the script
# names 16501), its film ("1650_movie1"; then 16502, "aolatree_goto"); in 奥拉之树 亚比 are fighting (YabiFighting: 朵朵兔's
# talk, "yabi_pull", a film, then the 拉开 button), 咪卡's talks 16511–16514 with two films ("1651_movie3",
# "1651_movie4") and the map ("map_show").
quest(1648, "失踪的小动物", [1649, 1650, 1651], 11, [150], 1, "ecologicalpark")
starters["1648"]["line"] = 2
step_panels(1648, [1649, 1650, 1651])
scene_row("ecologicalpark", 1648, [1649], [1648])
scene_row("toolshop", 1648, [1650])
scene_row("aolatree", 1648, [1651])
_n1648 = "失踪的小动物"
start["400_1648_ecologicalpark"] = xml(cx(MIKA, _mika, ch(_n1648, starterId=1648)))
talk["400_1649_ecologicalpark"] = xml(cx(MIKA, _mika, ch(_n1648, nested=[
    cx(HELLO, P("到流星购物街的道具店，问问米娜，看她有没有见过小白吧！"), ch(OK, taskId=1649, action="toolshop_goto"))])))
talk["3_1650_toolshop"] = xml(cx(MINA, _mina, ch(_n1648, action="fixCatPanel_show")))
talk["16501_1650_toolshop"] = xml(cx(MINA, _mina, ch(_n1648, action="1650_movie1")))
talk["16502_1650_toolshop"] = xml(cx(HELLO, P("跟踪着脚印，到奥拉之树，看看小白在不在这里吧！"), ch(OK, taskId=1650, action="aolatree_goto")))
talk["213_1651_aolatree"] = xml(cx(DUODUO_, _duoduo, ch(_n1648, action="yabi_pull")))
talk["16511_1651_aolatree"] = xml(cx(MIKA_, _mika, ch(_n1648, action="1651_movie3")))
talk["16512_1651_aolatree"] = xml(cx(MIKA_, _mika, ch(_n1648, action="1651_movie4")))
talk["16513_1651_aolatree"] = xml(cx(MIKA_, _mika, ch(_n1648, action="map_show")))
talk["16514_1651_aolatree"] = xml(cx(MIKA_, _mika, ch(_n1648, taskId=1651)))
# 1684 危险动物入侵？: 咪卡's two talks of 1685 open its two films (the second ends the step), her talk of 1686 a film,
# HELLO's another, hers after it; 依依 is asked (1687); in 奥拉广场 a tuft of hair is found and looked into (Task1688_2,
# pages turned with 下一页; then HELLO), the footprints lead to 十字大道, where a fainted kitten lies (Task1688_Cat:
# HELLO, a film, HELLO), and it is taken to 咪卡 (1690).
quest(1684, "危险动物入侵？", [1685, 1686, 1687, 1688, 1689, 1690], 11, [1648], 1, "ecologicalpark")
starters["1684"]["line"] = 2
panels["1684"].update({"cn": "mmo.taskpanel.task1684.Task1684", "fincn": "mmo.taskpanel.task1684.Task1684End"})
for _s in range(1685, 1691):
    panels[str(_s)] = {"cn": f"mmo.taskpanel.task1684.Task{_s}", "fn": "taskpanel/tp1684"}
scene_row("ecologicalpark", 1684, [1685, 1686, 1690], [1684])
scene_row("clothesshop", 1684, [1687])
scene_row("starland", 1684, [1688, 1689])
scene_row("crossroad", 1684, [1689])
_n1684 = "危险动物入侵？"
start["400_1684_ecologicalpark"] = xml(cx(MIKA, _mika, ch(_n1684, starterId=1684)))
talk["400_1685_ecologicalpark"] = xml(cx(MIKA, _mika, ch(_n1684, action="400_1685_ecologicalpark_end")))
talk["400_1685_ecologicalpark_1"] = xml(cx(MIKA, _mika, ch(_n1684, action="400_1685_ecologicalpark_1end")))
talk["400_1686_ecologicalpark"] = xml(cx(MIKA, _mika, ch(_n1684, action="400_1686_ecologicalpark_end")))
talk["1_1686_ecologicalpark_1"] = xml(cx(HELLO, P("去生态园看看咪卡是不是把小动物带出来了。"), ch(OK, action="1_1686_ecologicalpark_1end")))
talk["400_1686_ecologicalpark_2"] = xml(cx(MIKA, _mika, ch(_n1684, nested=[
    cx(HELLO, P("去潮流前线问问依依有没有看到咪卡的小猫吧。"), ch(OK, taskId=1686))])))
talk["31_1687_clothesshop"] = xml(cx(YIYI, _yiyi, ch(_n1684, nested=[
    cx(HELLO, P("来到奥拉广场了，没看到小动物，却看到地上有一团奇怪的毛发，那是什么？"), ch(OK, taskId=1687))])))
talk["1_1688_starland_2"] = xml(cx(HELLO, P("十字大道有一只晕倒的小猫，快去看看吧。"), ch(OK, taskId=1688)))
talk["1_1689_crossroad_1"] = xml(cx(HELLO, P("十字大道有一只晕倒的小猫，快去看看吧。"), ch(OK, action="1_1689_crossroad_1end")))
talk["1_1689_crossroad_2"] = xml(cx(HELLO, P("把这只受伤的小猫送到生态园的咪卡那里接受治疗吧。"), ch(OK, taskId=1689)))
talk["400_1690_ecologicalpark"] = xml(cx(MIKA, _mika, ch(_n1684, taskId=1690)))
# 1691 神奇的小动物: 贝鲁特's talk opens a film (1692); 萨鲁奇's opens his pages on the 小动物 (Task1693_1, 上一页/下一页,
# 关闭; then his talk, a film that ends 1693); 哈鲁达 comes with the 绝密资料 (two films; 1694), is fought (task 亚比 10301:
# a win ends 1695, a loss his "aolatree_1"), runs (three films; 1696) and is stopped at 太空港 (three films and 咪卡's
# talk, then her picture of the 小动物, whose 关闭 ends 1697). Its end panel gives a 小猫幼仔 (zoo animal 5).
quest(1691, "神奇的小动物", [1692, 1693, 1694, 1695, 1696, 1697], 11, [1684], 1, "yabistudy")
starters["1691"]["line"] = 2
panels["1691"].update({"cn": "mmo.taskpanel.task1691.Task1691", "fincn": "mmo.taskpanel.task1691.Task1691End"})
for _s in range(1692, 1698):
    panels[str(_s)] = {"cn": f"mmo.taskpanel.task1691.Task{_s}", "fn": "taskpanel/tp1691"}
scene_row("yabistudy", 1691, [1692], [1691])
scene_row("aolatree", 1691, [1693, 1694, 1695, 1696])
scene_row("teambattleoutside", 1691, [1697])
_n1691 = "神奇的小动物"
start["11_1691_yabistudy"] = xml(cx(BERUTE, _berute, ch(_n1691, starterId=1691)))
talk["11_1692_yabistudy"] = xml(cx(BERUTE, _berute, ch(_n1691, action="11_1692_yabistudy_end")))
talk["11_1692_yabistudy_1"] = xml(cx(BERUTE, _berute, ch(_n1691, nested=[
    cx(HELLO, P("去奥拉之树问问萨鲁奇有关小动物的资料吧。"), ch(OK, taskId=1692))])))
talk["44_1693_aolatree"] = xml(cx(SALUQI, _saluqi, ch(_n1691, action="44_1693_aolatree_end")))
talk["44_1693_aolatree_1"] = xml(cx(SALUQI, _saluqi, ch(_n1691, action="44_1693_aolatree_1end")))
talk["8_1694_aolatree"] = xml(cx(HALUDA, _haluda, ch(_n1691, action="8_1694_aolatree_end")))
talk["8_1694_aolatree_1"] = xml(cx(HALUDA, _haluda, ch(_n1691, action="8_1694_aolatree_1end")))
talk["1_1694_aolatree_2"] = xml(cx(HELLO, P("哈鲁达居然来到奥拉之树耀武扬威，打败他吧！"), ch(OK, taskId=1694)))
talk["8_1695_aolatree"] = xml(cx(HALUDA, _haluda, ch(_n1691, action="8_1695_aolatree_end")))
talk["8_1695_aolatree_1"] = xml(cx(HALUDA, _haluda, ch(_n1691, action="8_1695_aolatree_end")))
talk["8_1696_aolatree"] = xml(cx(HALUDA, _haluda, ch(_n1691, action="8_1696_aolatree_end")))
talk["8_1696_aolatree_1"] = xml(cx(HALUDA, _haluda, ch(_n1691, action="8_1696_aolatree_1end")))
talk["8_1696_aolatree_2"] = xml(cx(HALUDA, _haluda, ch(_n1691, action="8_1696_aolatree_2end")))
talk["404_1696_aolatree_3"] = xml(cx(MIKA_, _mika, ch(_n1691, nested=[
    cx(HELLO, P("快去太空港拦截哈鲁达，救回小动物！"), ch(OK, taskId=1696))])))
talk["8_1697_teambattleoutside"] = xml(cx(HALUDA, _haluda, ch(_n1691, action="8_1697_teambattleoutside_end")))
talk["1_1697_teambattleoutside_1"] = xml(cx(HELLO, P("快去太空港拦截哈鲁达，救回小动物！"), ch(OK, action="1_1697_teambattleoutside_1end")))
talk["1_1697_teambattleoutside_2"] = xml(cx(HELLO, P("快去太空港拦截哈鲁达，救回小动物！"), ch(OK, action="1_1697_teambattleoutside_2end")))
talk["404_1697_teambattleoutside_3"] = xml(cx(MIKA_, _mika, ch(_n1691, action="404_1697_teambattleoutside_3end")))

# ---------------------------------------------------------------- 1698 依依的时装梦想 (流星购物街, 2012)
# taskext/task1698 (Task1698Initialler) and taskpanel/tp1698 (its title 依依的时装梦想). 依依 (31) has lost her ideas
# for the first 奥拉时装节: her start opens her talk of 1699 ("1698_next"), the 筹备 pages (choubeiMovie, two pages)
# and the design film; 米娜 (3) is busy (busyMiNa); 安娜 (32) has 米娜 come over (MiNaComing; 米娜 (410) then stays in
# the 家具店 at 625,280), asks whether one has an animal in the 动物园 ("1702_next" / "1703_AnimalInZoo": ZooClient
# 97_4, her "hasAnimalInZoo" or "hasNotAnimalInZoo") and photographs the 小动物 (takePicture, 拍照; her
# "afterTakingPicture"); 依依 sees the pictures with 安娜 and 米娜 (AnNaAndMiNa) and opens the 时装节's 展示台
# (springfestvial/zhanshitai). Each film is played as its step ends (the talks' other answers are lost); the
# script's 布置 film (buzhiMovie) and 安娜's busy page (busyAnNa) have no talk left to open them.
quest(1698, "依依的时装梦想", [1699, 1700, 1701, 1702, 1703, 1704], 11, [150], 1, "clothesshop")
starters["1698"]["line"] = 2
step_panels(1698, [1699, 1700, 1701, 1702, 1703, 1704])
scene_row("clothesshop", 1698, [1699, 1700, 1704], [1698])
scene_row("toolshop", 1698, [1701])
scene_row("furnitureshop", 1698, [1702, 1703, 1704])
_n1698 = "依依的时装梦想"
start["31_1698_clothesshop"] = xml(cx(YIYI, _yiyi, ch(_n1698, starterId=1698, action="1698_next")))
talk["31_1699_clothesshop"] = xml(cx(YIYI, _yiyi, ch(_n1698, nested=[
    cx(HELLO, P("流星购物街中潮流前线的依依，到底在苦恼着什么呢？赶快去问问她吧！"), ch(OK, taskId=1699, action="1699_choubeiMovie"))])))
talk["31_1700_clothesshop"] = xml(cx(YIYI, _yiyi, ch(_n1698, nested=[
    cx(HELLO, P("快去流星购物街的道具店，问问米娜有什么办法能够帮助依依吧。"), ch(OK, taskId=1700, action="1700_designMovie"))])))
talk["3_1701_toolshop"] = xml(cx(MINA, _mina, ch(_n1698, nested=[
    cx(HELLO, P("去流星购物街的家具店，找安娜一起商量该如何帮助依依找回灵感吧。"), ch(OK, taskId=1701, action="1701_busyMiNa"))])))
talk["32_1702_furnitureshop"] = xml(cx(ANNA, _anna, ch(_n1698, action="1702_MiNaComing")))
talk["32_1702_AfterMiNaComing"] = xml(cx(ANNA, _anna, ch(_n1698, taskId=1702, action="1702_next")))
talk["32_1703_furnitureshop"] = xml(cx(ANNA, _anna, ch(_n1698, action="1703_AnimalInZoo")))
talk["32_1703_hasAnimalInZoo"] = xml(cx(ANNA, _anna, ch(_n1698, action="1703_takePicture")))
talk["32_1703_hasNotAnimalInZoo"] = xml(cx(HELLO, P("如果你已经拥有小动物的话，就到流星购物街的家具店，找安娜拍摄一张照片吧！"), ch(OK)))
talk["32_1703_afterTakingPicture"] = xml(cx(HELLO, P("拍摄好了小动物的照片，让我们一起到潮流前线，帮助依依找回灵感吧！"), ch(OK, taskId=1703)))
talk["31_1704_clothesshop"] = xml(cx(YIYI, _yiyi, ch(_n1698, action="1704_AnNaAndMiNa")))
talk["31_1704_AfterShowPictures"] = xml(cx(YIYI, _yiyi, ch(_n1698, taskId=1704, action="1704_shizhuangjie")))

# ---------------------------------------------------------------- 1335 手绘礼物 (流星大陆, May 2012)
# taskext/task1335 (Task1335Initialler) and taskpanel/tp1335 (its title 手绘礼物). A 小奥拉 (316) in 流星大陆 cries:
# 多克特 (46) took his paper and pen for his mother's card. 多克特 is caught in 幻影丛林 (the script's talk of 1338 there
# opens as 1337 ends), beaten twice (task 亚比 10319: a win his "fightWin", a loss his "fightLose"), gives back the paper
# (392, "1338_getPaper") and, running away ("1339_runAway"), the pen (393, "1339_getPen"); the 小奥拉 is given them
# (his talk of 1341 opens as 1340 ends) and the card is drawn with him (PostCard: "Alter_succeed" his "alterFinish",
# "Alter_fail" HELLO's "alterLose"). Neither stands in the later table: the 小奥拉 by 流星大陆's fountain; 幻影丛林 is
# no room of the January 2013 world (its road led to 奥拉之树), so 多克特 is caught in 奥拉之树 (REBUILT script,
# RECONSTRUCTED place; tools/data/scene-npcs-2012.json). The script names his talk of 1338 "jungle" (kept as its key).
KID, DOKTER = 316, 46
_kid = D("妈妈，母亲节快乐！")
_dokter = D("我多克特的实验品是无敌的！")
quest(1335, "手绘礼物", [1336, 1337, 1338, 1339, 1340, 1341], 11, [150], 1, "starland")
starters["1335"]["line"] = 2
panels["1335"].update({"cn": "mmo.taskpanel.task1335.Task1335", "fincn": "mmo.taskpanel.task1335.Task1335End"})
for _s in range(1336, 1342):
    panels[str(_s)] = {"cn": f"mmo.taskpanel.task1335.Task{_s}", "fn": "taskpanel/tp1335"}
scene_row("starland", 1335, [1336, 1340, 1341], [1335])
scene_row("aolatree", 1335, [1337, 1338, 1339])
_n1335 = "手绘礼物"
start["316_1335_starland"] = xml(cx(KID, _kid, ch(_n1335, starterId=1335, action="1335_nextTalk")))
talk["316_1336_nextTalk"] = xml(cx(KID, _kid, ch(_n1335, nested=[
    cx(HELLO, P("达斯特人真嚣张，去幻影丛林追上多克特吧。"), ch(OK, taskId=1336))])))
talk["316_1336_starland"] = talk["316_1336_nextTalk"]
talk["46_1337_aolatree"] = xml(cx(DOKTER, _dokter, ch(_n1335, taskId=1337)))
talk["46_1338_aolatree"] = xml(cx(DOKTER, _dokter, ch(_n1335, nested=[
    cx(HELLO, P("抢了别人的东西还不认错，那我们可要不客气了。"), ch(OK, action="1338_fight"))])))
talk["46_1338_fightWin"] = xml(cx(DOKTER, _dokter, ch(_n1335, taskId=1338, action="1338_getPaper")))
talk["46_1338_fightLose"] = xml(cx(DOKTER, _dokter, ch(OK)))
talk["46_1339_aolatree"] = xml(cx(DOKTER, _dokter, ch(_n1335, nested=[
    cx(HELLO, P("似乎还有一支笔在多克特那，再次打败多克特，拿到那支笔吧。"), ch(OK, action="1339_fight"))])))
# The script opens these two by their 2012 room's key.
talk["46_1338_jungle"] = talk["46_1338_aolatree"]
talk["46_1339_jungle"] = talk["46_1339_aolatree"]
talk["46_1339_fightWin"] = xml(cx(DOKTER, _dokter, ch(_n1335, action="1339_runAway")))
talk["46_1339_fightLose"] = xml(cx(DOKTER, _dokter, ch(OK)))
talk["46_1339_nextTalk"] = xml(cx(HELLO, P("帮流星大陆的小奥拉拿回了他的东西，快去流星大陆把东西物归原主吧。"), ch(OK, taskId=1339, action="1339_getPen")))
talk["316_1340_starland"] = xml(cx(KID, _kid, ch(_n1335, taskId=1340)))
talk["316_1341_starland"] = xml(cx(KID, _kid, ch(_n1335, nested=[
    cx(HELLO, P("和流星大陆的小奥拉一起，为妈妈做一张漂亮的明信片吧。"), ch(OK, action="1341_alterBegin"))])))
talk["1_1341_alterLose"] = xml(cx(HELLO, P("和流星大陆的小奥拉一起，为妈妈做一张漂亮的明信片吧。"), ch(OK, action="1341_alterBegin")))
talk["316_1341_alterFinish"] = xml(cx(KID, _kid, ch(_n1335, taskId=1341)))

# ---------------------------------------------------------------- 1659 冰拳之王 (艾夕区, 2012)
# taskext/task1659 and taskpanel/tp1659 (its title 冰拳之王). 亚诺 (4) starts it ("1659_afterStart": his talk of 1660,
# "secondTalk"); 查德 (6) in 寒冰矿场 saved a wounded 亚比; in 寒冰洞 (aixiscene6) 冰拳艾司 (64) wakes (a film; his
# "secondTalk"), wants to leave (a film; HELLO's "secondTalk"), and 哈鲁达 (8), who struck him, comes after him (films;
# 哈鲁达's "secondTalk", "thirdTalk", then a fight with his SR战士 (task 亚比 40328, Lv100), lost as the script has it:
# a win only says "去买彩票吧", a loss his "fourthTalk"; a last film and HELLO's "lastTalk"). Then 查德 is asked (亚诺
# stands by him while 1665 is done, as the script puts him) and 冰拳艾司 is talked into staying (1705: its panel's text).
# RECONSTRUCTED: 1705 last, and who is asked at 1665 (查德, as its panel says).
YANUO, CHADE, ICEFIST = 4, 6, 64
_yanuo = D("你好！欢迎来到艾夕区，这里可是一个神奇美丽的地方！")
_chade = D("不管在哪，辛勤的劳动总是能获得人们的赞赏吧！好好努力哟！")
_icefist = D("我一定会成为冰拳之王！")
quest(1659, "冰拳之王", [1660, 1661, 1662, 1663, 1664, 1665, 1705], 11, [150], 1, "aixiscene3")
starters["1659"]["line"] = 2
step_panels(1659, [1660, 1661, 1662, 1663, 1664, 1665, 1705])
scene_row("aixiscene3", 1659, [1660, 1661, 1665], [1659])
scene_row("aixiscene6", 1659, [1662, 1663, 1664, 1705])
_n1659 = "冰拳之王"
start["4_1659_aixiscene3"] = xml(cx(YANUO, _yanuo, ch(_n1659, starterId=1659, action="1659_afterStart")))
talk["4_1660_secondTalk"] = xml(cx(YANUO, _yanuo, ch(_n1659, nested=[
    cx(HELLO, P("查德救了一只受伤的亚比，赶快去问问他发生了什么事情吧！"), ch(OK, taskId=1660))])))
talk["4_1660_aixiscene3"] = talk["4_1660_secondTalk"]
talk["6_1661_aixiscene3"] = xml(cx(CHADE, _chade, ch(_n1659, nested=[
    cx(HELLO, P("赶快去艾夕区的寒冰洞看看受伤的亚比醒了没有吧！"), ch(OK, taskId=1661))])))
talk["64_1662_aixiscene6"] = xml(cx(ICEFIST, _icefist, ch(_n1659, action="1662_movie1")))
talk["64_1662_secondTalk"] = xml(cx(ICEFIST, _icefist, ch(_n1659, nested=[
    cx(HELLO, P("冰拳艾司已经醒来，可是他坚持要离开，赶快去看看吧！"), ch(OK, taskId=1662))])))
talk["64_1663_aixiscene6"] = xml(cx(ICEFIST, _icefist, ch(_n1659, action="1663_movie1")))
talk["1_1663_secondTalk"] = xml(cx(HELLO, P("暗伤冰拳艾司的坏蛋追到了寒冰洞，会发生什么事情呢？"), ch(OK, taskId=1663, action="1664_movie1")))
talk["64_1664_aixiscene6"] = xml(cx(ICEFIST, _icefist, ch(_n1659, action="1664_movie1")))
talk["8_1664_secondTalk"] = xml(cx(HALUDA, _haluda, ch(_n1659, action="1664_movie2")))
talk["8_1664_thirdTalk"] = xml(cx(HALUDA, _haluda, ch(_n1659, action="startFight")))
talk["8_1664_aixiscene6"] = talk["8_1664_thirdTalk"]
talk["8_1664_fourthTalk"] = xml(cx(HALUDA, _haluda, ch(_n1659, action="1664_movie3")))
talk["1_1664_lastTalk"] = xml(cx(HELLO, P("哈鲁达被赶走了，冰拳艾司也要离开艾夕区了，赶快去寒冰矿场问问查德怎么办？"), ch(OK, taskId=1664)))
talk["6_1665_aixiscene3"] = xml(cx(CHADE, _chade, ch(_n1659, nested=[
    cx(HELLO, P("冰拳艾司准备离开寒冰洞了，但是艾夕区居民希望它留下，赶快去帮忙劝劝冰拳艾司吧"), ch(OK, taskId=1665))])))
talk["64_1705_aixiscene6"] = xml(cx(ICEFIST, _icefist, ch(_n1659, taskId=1705)))

# ---------------------------------------------------------------- 95 猫王子哈里失踪 (索里德, 2010–11)
# taskext/task95 and taskpanel/tp95. In 新世界 (suolide4) 猫王子哈里 (16) is gone while the quest can start or is done
# (Task95Initialler); 猫王艾维斯 (17) starts it; 随从哈夫 (18) is asked, and his "showSC" brings 随从哈达 (22, 可帕斯's man,
# at 300,400), who tells (96); 索里克斯 (24) in 风暴之眼 is asked (97) and, his riddle answered, gives the 遗迹地图
# ("getMap": item 29, an item step); in 遗迹区域 (suolide1) the entrance the map shows is clicked, a film follows and
# 哈里 is found with 斯多恩 (25) upon him (his talk "suolide1"); the fight is asked for by the system panel "SysPanel"
# ("clickToFight", "confirmFight": task 亚比 10071, 斯多恩; a win ends 100, a loss 哈里's "fail"); 哈里 is talked to and
# runs off ("princeGone", 101); 艾维斯 is told (102); 哈里, back in 新世界 at 600,300, is talked to (103), and 104 ends
# by itself there. The riddle's words and every line but the panels' are lost: the NPCs' own lines and the panels'.
# RECONSTRUCTED: who is asked at 96 (哈夫, then 哈达, as the script brings him in).
HARRY, ELVIS, HAFU, HADA, SOLIX, STONE = 16, 17, 18, 22, 24, 25
_harry = D("多么希望能独自去探险啊，探险最刺激了！")
_elvis = D("小勇士，欢迎来到索里德。")
_hafu = D("我们的猫王子年轻有为，是索里德的希望。")
_hada = D("可帕斯大人最伟大！")
_solix = D("智慧是进步的力量。")
_p100 = P("猫王子哈里正被斯多恩袭击，快帮助猫王子哈里打败斯多恩吧。")
quest(95, "猫王子哈里失踪", [96, 97, 98, 99, 100, 101, 102, 103, 104], 11, [150], 2, "suolide4",
      step_types={98: (14, "0|29:1"), 100: (101, "10071,1")})
starters["95"]["line"] = 2
step_panels(95, [96, 97, 98, 99, 100, 101, 102, 103])
panels["104"] = panels["103"]
scene_row("suolide4", 95, [96, 102, 103, 104], [95])
scene_row("suolide3", 95, [97, 98])
scene_row("suolide1", 95, [99, 100, 101])
scene_row("suolide2", 95, [101])
_n95 = "猫王子哈里失踪"
start["17_95_suolide4"] = xml(cx(ELVIS, _elvis, ch(_n95, starterId=95, nested=[
    cx(HELLO, P("猫王的随从似乎知道些什么，快向他们打听下猫王子哈里的下落吧。"), ch(OK))])))
talk["18_96_suolide4"] = xml(cx(HAFU, _hafu, ch(_n95, action="showSC")))
talk["22_96_suolide4"] = xml(cx(HADA, _hada, ch(_n95, nested=[
    cx(HELLO, P("索里克斯很有可能知道猫王子哈里的下落，快去问问它吧。"), ch(OK, taskId=96))])))
talk["24_97_suolide3"] = xml(cx(SOLIX, _solix, ch(_n95, nested=[
    cx(HELLO, P("快答对索里克斯的迷题吧，然后你就可以得到遗迹地图，去找猫王子了。"), ch(OK, taskId=97))])))
talk["24_98_suolide3"] = xml(cx(SOLIX, _solix, ch(_n95, nested=[
    cx(HELLO, P("快按照遗迹地图的指示去遗迹区域寻找猫王子哈里吧。"), ch(OK, action="getMap"))])))
talk["16_99_suolide1"] = xml(cx(HARRY, _harry, ch(_n95, nested=[cx(HELLO, _p100, ch(OK, taskId=99, action="clickToFight"))])))
talk["0_0_SysPanel"] = xml(cx(HELLO, _p100, ch(OK, action="confirmFight")))
talk["16_100_suolide1"] = xml(cx(HARRY, _harry, ch(_n95, action="clickToFight")))
talk["25_100_suolide1"] = xml(cx(STONE, D("Zzzz"), ch(_n95, action="clickToFight")))
talk["16_100_fail"] = xml(cx(HARRY, _harry, ch(_n95, action="clickToFight")))
talk["16_101_suolide1"] = xml(cx(HARRY, _harry, ch(_n95, nested=[
    cx(HELLO, P("已经找到猫王子哈里了，不要让老猫王担心，快去通知他吧。"), ch(OK, taskId=101, action="princeGone"))])))
talk["17_102_suolide4"] = xml(cx(ELVIS, _elvis, ch(_n95, nested=[
    cx(HELLO, P("劝劝猫王子哈里，让他做一个认真负责的国王，好好治理索里德吧。"), ch(OK, taskId=102))])))
talk["16_103_suolide4"] = xml(cx(HARRY, _harry, ch(_n95, taskId=103)))

# ---------------------------------------------------------------- 1405 传说中的卧底 (端午节, June 2012)
# taskext/task1405 and taskpanel/tp1405 (its title 传说中的卧底; its 任务奖励 2500 / 1500 / 40 and ten 粽子, item 397
# 端午节粽子). 粽子小奥拉 (344) in 流星大陆 speaks as it starts (a film; HELLO's "starland_1"; another film as 1407 starts);
# in 哈哈泡泡街 (hubblebubblestreet1) five 粽子 by the 龙舟 shout "哈哈！交出国宝《离骚》！" and one clicked calls 绿叶小粽
# (345: his "hubblebubblestreet1_1", a film, his "_2"); 绿叶小粽's talk of 1408 (a film, HELLO's); 彩虹预言者 (348) at
# 598,210 tells of her stolen gift (HELLO's); a fighting 粽子 clicked (films, HELLO's) brings 黄金小粽 (347). The four
# have no line in the 2013 data: their talks are their answers only. 粽子小奥拉 stands by 流星大陆's fountain
# (tools/data/scene-npcs-2012.json).
ZZKID, LVYE, HUANGJIN, RAINBOW = 344, 345, 347, 348
_n1405 = "传说中的卧底"
quest(1405, "传说中的卧底", [1406, 1407, 1408, 1409, 1410], 11, [150], 1, "starland")
starters["1405"]["line"] = 2
step_panels(1405, [1406, 1407, 1408, 1409, 1410])
scene_row("starland", 1405, [1406, 1407], [1405])
scene_row("hubblebubblestreet1", 1405, [1407, 1408, 1409, 1410])
start["344_1405_starland"] = xml(cx(ZZKID, "", ch(_n1405, starterId=1405)))
talk["344_1406_starland"] = xml(cx(ZZKID, "", ch(_n1405, action="344_1406_starlandend")))
talk["1_1406_starland_1"] = xml(cx(HELLO, P("到泡泡街的龙舟附近，调查粽子和国宝《离骚》的下落。"), ch(OK, taskId=1406)))
talk["345_1407_hubblebubblestreet1_1"] = xml(cx(LVYE, "", ch(_n1405, action="345_1407_hubblebubblestreet1_1end")))
talk["345_1407_hubblebubblestreet1_2"] = xml(cx(LVYE, "", ch(_n1405, nested=[
    cx(HELLO, P("到星光游乐园的泡泡街上，寻找传说中的卧底——粽子吧！"), ch(OK, taskId=1407))])))
talk["345_1408_hubblebubblestreet1"] = xml(cx(LVYE, "", ch(_n1405, action="345_1408_hubblebubblestreet1end")))
talk["1_1408_hubblebubblestreet1_1"] = xml(cx(HELLO, P("端午节来临之际，彩虹预言者为小奥拉准备的礼物竟然被盗了，快去星光游乐园的泡泡街问问她发生了什么吧！"), ch(OK, taskId=1408)))
talk["348_1409_hubblebubblestreet1"] = xml(cx(RAINBOW, "", ch(_n1405, action="348_1409_hubblebubblestreet1end")))
talk["1_1409_hubblebubblestreet1_1"] = xml(cx(HELLO, P("星光游乐园的泡泡街上，好像有人在打架，难道卧底粽子就在其中？快去看看吧！"), ch(OK, taskId=1409)))
talk["1_1410_hubblebubblestreet1_1"] = xml(cx(HELLO, P("星光游乐园的泡泡街上，好像有人在打架，难道卧底粽子就在其中？快去看看吧！"), ch(OK, action="1_1410_hubblebubblestreet1_1end")))
talk["347_1410_hubblebubblestreet1_2"] = xml(cx(HUANGJIN, "", ch(_n1405, taskId=1410, action="347_1410_hubblebubblestreet1_2end")))

# ---------------------------------------------------------------- 1619 萨鲁奇的心意 (奥拉周年庆, July 2012)
# taskext/task1619 (Task1619Initialler, TaskSceneConfig) and taskpanel/tp1619 (its title 萨鲁奇的心意; its 任务奖励 神秘
# 大礼物, no numbers: the 礼物 is the script's own). 萨鲁奇 (44) gives the player a car and forty minutes (Clock, its
# 我要放弃任务) to take his gifts round: 小南姐姐 (43, 图书馆), 绯雪 (42, 爱心协会), 亚瑟 (147, 蓝宝石要塞), 芭芭拉 (35),
# 米娜 (3), 安娜 (32), 依依 (31), 瑞斯 (340, 战队要塞), 贝鲁特 (11), 普伦博士 (14), and back to him. Every talk
# "<npc>_<step>_<scene>" says, at its end ("..._end"), where the next gift goes (NextPanel, TaskSceneConfig's own
# words); rooms are left only by their ways out while the run lasts (the script stops the map's jumps). His last talk
# opens the 礼物 wheel (GiftPanel: its 开始 ends 1631; PeriodicActiveExtension 91_15 draws the 倍数, game.ts).
_n1619 = "萨鲁奇的心意"
_run = [(1620, 44, "aolatree", D("历史是灿烂的银河，我们都是这银河中闪亮的星星。")),
        (1621, 43, "library", D("欢迎你们，你有什么烦恼可以向我倾诉哦！")),
        (1622, 42, "loveassociation", _feixue),
        (1623, 147, "bluesquare", ARTHUR_GREETING),
        (1624, 35, "starland", _babala),
        (1625, 3, "toolshop", _mina),
        (1626, 32, "furnitureshop", _anna),
        (1627, 31, "clothesshop", _yiyi),
        (1628, 340, "teambattlefort", D("看看前方，星海里有最美丽的风景，用心去欣赏吧。")),
        (1629, 11, "yabistudy", _berute),
        (1630, 14, "helloschool", PULUN_GREETING)]
quest(1619, _n1619, [s for s, *_ in _run] + [1631], 11, [150], 1, "aolatree")
starters["1619"]["line"] = 2
step_panels(1619, [s for s, *_ in _run] + [1631])
scene_row("aolatree", 1619, [1620, 1631], [1619])
for _s, _npc, _scene, _line in _run:
    if _scene != "aolatree":
        scene_row(_scene, 1619, [_s])
    talk[f"{_npc}_{_s}_{_scene}"] = xml(cx(_npc, _line, ch(_n1619, taskId=_s, action=f"{_npc}_{_s}_{_scene}_end")))
start["44_1619_aolatree"] = xml(cx(44, _run[0][3], ch(_n1619, starterId=1619)))
talk["44_1631_aolatree"] = xml(cx(44, _run[0][3], ch(_n1619, action="44_1631_aolatree_end")))

# ---------------------------------------------------------------- 356 奇迹冰殿的黑洞 (幻影冰宫, 2011)
# taskext/task356 and taskpanel/tp356 (its 任务奖励 5000 / 1000 / 150). In 奇迹冰殿 (aixiscene4) a 卫兵 (82) lets the
# player into the 黑洞 ("82_357_enterfb": IFbService.joinFb, 幻影冰宫 简单; 357 ends on entering); in fbaixi1 a 神秘黑影
# (83) appears and goes ("83_359_fbaixi1", a film; HELLO's -3651 / -3652, 359); in fbaixi2 HELLO speaks
# ("1_360_fbaixi2"), the 黑影 and 尤莱亚 (84) appear and go (Task360Command: "83_360_fbaixi2", "84_360_fbaixi2"), and
# the room's 亚比 beaten 尤莱亚 speaks again ("84_360_fightend", whose answer ends 360); in fbaixi6 尤莱亚's
# "84_361_fbaixi6" (361); in 冰宫前殿 (fbaixi7) the 守门人 (85) opens the room's game ("85_362_playgame"), whose win
# lays the 令牌 (item 121; "0_362_fbaixi7"; 362), and the 令牌 shown he opens the door ("85_366_opendoor", 366); in
# 冰风地带 (fbaixi8) the 黑影 ("83_363_fbaixi8") and 尤莱亚 (fightInCopy 1: "84_363_fbaixi8", 363) are fought past and
# the floor gives way to 风暴核心 (fbaixi9), where the 黑影 shows 拉贝尔 (86: "83_384_fbaixi9", "86_384_fbaixi9", his
# fight) and 尤莱亚 hands over ("84_384_fbaixi9", "84_384_getandgo": 364); 维克 (13) in 传送核心 ends it (365). Every
# line is lost: the NPCs' own lines (神秘黑影 and the 卫兵 have none: answers only) and the panels'. RECONSTRUCTED:
# 维克 giving the quest (365's 快回去传送核心找维克交付任务), the 卫兵's spot in 奇迹冰殿.
GUARD, SHADOW, YOULAIYA, GATEKEEPER, LABEIER, VICTOR = 82, 83, 84, 85, 86, 13
_n356 = "奇迹冰殿的黑洞"
_victor = D("维克的礼箱已经消失好久了，可能是亚特兰蒂斯的阴谋……")
_youlaiya = D("我誓死都要守护拉贝尔！")
_gatekeeper = D("没有主人的令牌，不能进入冰宫！")
_s356 = [357, 359, 360, 361, 362, 366, 363, 364, 365]
quest(356, _n356, _s356, 11, [150], 1, "aixiscene4")
starters["356"]["line"] = 2
step_panels(356, _s356)
scene_row("maintown1", 356, [365], [356])
scene_row("aixiscene4", 356, [357])
scene_row("fbaixi1", 356, [359])
scene_row("fbaixi2", 356, [360])
scene_row("fbaixi6", 356, [361])
scene_row("fbaixi7", 356, [362, 366])
scene_row("fbaixi8", 356, [363])
scene_row("fbaixi9", 356, [364])
_p357 = P("快到艾夕区的奇迹冰殿进入黑洞了解情况吧。")
_p360 = P("黑洞里出现熟悉的神秘幻影，他究竟是谁？快紧跟着去看看吧！")
_p361 = P("又出现另外一个黑影，快赶上去看看吧。")
_p362 = P("在黑暗的冰封回廊中寻找出路吧。")
_p366 = P("得到令牌了，赶快进入冰宫吧！")
_p363 = P("打败尤莱亚，追寻神秘的幻影。")
_p364 = P("神秘的黑影究竟是谁？到风暴核心查探究竟吧！")
_p365 = P("快回去传送核心找维克交付任务吧！")
start["13_356_maintown1"] = xml(cx(VICTOR, _victor, ch(_n356, starterId=356, nested=[cx(HELLO, P("快到艾夕区的奇迹冰殿了解情况吧。"), ch(OK))])))
talk["82_357_aixiscene4"] = xml(cx(GUARD, "", ch(_n356, action="82_357_enterfb")))
talk["0_0_83_359_fbaixi1"] = xml(cx(SHADOW, "", ch(_n356, action="83_359_labeierdisappear")))
talk["1_-3651_hello"] = xml(cx(HELLO, _p360, ch(OK)))
talk["1_-3652_hello"] = xml(cx(HELLO, _p360, ch(OK)))
talk["0_0_1_360_fbaixi2"] = xml(cx(HELLO, _p360, ch(OK)))
talk["0_0_83_360_fbaixi2"] = xml(cx(SHADOW, "", ch(_n356, action="83_360_labeierdisappear")))
talk["0_0_84_360_fbaixi2"] = xml(cx(YOULAIYA, _youlaiya, ch(_n356, action="84_360_youlaiyadisappear")))
talk["0_0_84_360_fightend"] = xml(cx(YOULAIYA, _youlaiya, ch(_n356, nested=[cx(HELLO, _p361, ch(OK, taskId=360))])))
talk["0_0_84_361_fbaixi6"] = xml(cx(YOULAIYA, _youlaiya, ch(_n356, nested=[cx(HELLO, _p362, ch(OK))])))
talk["85_362_fbaixi7"] = xml(cx(GATEKEEPER, _gatekeeper, ch(_n356, action="85_362_playgame")))
talk["0_0_0_362_fbaixi7"] = xml(cx(HELLO, _p366, ch(OK)))
talk["85_366_fbaixi7"] = xml(cx(GATEKEEPER, _gatekeeper, ch(_n356, action="85_366_opendoor")))
talk["0_0_83_363_fbaixi8"] = xml(cx(SHADOW, "", ch(_n356, action="83_363_labeiredisappear", nested=[cx(HELLO, _p363, ch(OK))])))
talk["84_363_fbaixi8"] = xml(cx(YOULAIYA, _youlaiya, ch(_n356, action="84_363_readytofight")))
talk["0_0_83_384_fbaixi9"] = xml(cx(SHADOW, "", ch(_n356, action="83_384_labeierappear")))
talk["0_0_86_384_fbaixi9"] = xml(cx(LABEIER, D("寻找纯净能源，恢复奥拉之辉，是我义不容辞的责任。"), ch(_n356, action="86_384_readytofight")))
talk["0_0_84_384_fbaixi9"] = xml(cx(YOULAIYA, _youlaiya, ch(_n356, action="84_384_getandgo", nested=[cx(HELLO, _p365, ch(OK, action="gotoweike"))])))
talk["13_365_maintown1"] = xml(cx(VICTOR, _victor, ch(_n356, taskId=365)))

# ---------------------------------------------------------------- the 宇宙职业联盟's 协会 (December 2011 – 2012)
# The quests that made one a member of the 冒险协会, 动物协会 and 酷玩协会 (their scripts: taskext/task1980, task1909,
# task2105; the later scene table keeps their rows, commented out). Their panels (taskpanel/tp1980 …) and titles are
# lost: RECONSTRUCTED the names (加入冒险协会 …, as 咪卡's 动物园 button in task1909 says "加入动物协会"), their place
# among the quests (宇宙职业联盟, area 301), that they follow the newbie quest. Each ends with
# OccupationClient.registerOccupation (AvocationExtension 69_1; unions.ts).
UNION_AREA = 301
LELETU, PIPI, ZAIZAI = 239, 488, 466
_leletu = D("YO，YO！游戏多多，奖励多多，YEAH！")
# 1980 加入冒险协会: every line is the script's own (Task1980NpcPanelConfig). 维克 (13) in 传送核心 starts it
# ("1980_finish": his 1981 talk); his 常识 questions (Question1981_1, _2; then "13_1981_after_examine", 1981); in 流沙区域
# (suolide2) the 宝藏 is dug up (Treasure1982, 皮皮's film; 皮皮 (488) speaks, 1982), 皮皮 is fought ("1983_fight": task
# 亚比 10694) and hands the 宝藏 over (a film, 1983); 维克's 望远镜 (Telescope1984: its stars, 1984); 维克 and 皮皮 (489)
# make one a 冒险家 (a film; "1985_get_title": 69_1, 1985).
quest(1980, "加入冒险协会", [1981, 1982, 1983, 1984, 1985], 11, [150], UNION_AREA, "maintown1")
step_panels(1980, [1981, 1982, 1983, 1984, 1985])
scene_row("maintown1", 1980, [1981, 1982, 1983, 1984, 1985], [1980])
scene_row("suolide2", 1980, [1982, 1983])
# 1909 加入动物协会: every line is the script's own (Task1909NpcPanelConfig). 咪卡 (400) in 生态园 starts it; she and 仔仔
# (466) talk (1910); 仔仔's quiz (Task1911_1, _2; 咪卡's "ecologicalpark_1", 1911: "来，奖你一只小狗狗！", a 小狗 for
# the 动物仓库, tasks.ts STEP_REWARDS); in one's own 动物园 咪卡 waits by the door (her "加入动物协会": an animal put into
# the zoo, 1912; the scene table's row for it is any room's, nm="*"); back in 生态园 her book to put together
# (Task1913_1, 1913); a film, then 1914, and when the quest is done 69_1 and the 动物协会's film.
quest(1909, "加入动物协会", [1910, 1911, 1912, 1913, 1914], 11, [150], UNION_AREA, "ecologicalpark")
step_panels(1909, [1910, 1911, 1912, 1913, 1914])
scene_row("ecologicalpark", 1909, [1910, 1911, 1913, 1914], [1909])
scene_row("*", 1909, [1912])
# 咪卡 clicked in 生态园 while the zoo's step is being done: her line of the script for it ("…doing2").
talk["400_1912_ecologicalpark"] = xml(cx(MIKA, "快回到你的动物园，养只小动物来瞧瞧吧！", ch("好啊！养小动物可是我的强项！")))
# 2105 加入酷玩协会: its script's conversations (乐乐兔's, 239) are lost. 乐乐兔 in 星光游乐场 starts it with his own line
# and the quest's name ("2105_starter": "nextTalk" of 2106, 2106); from there the script goes from each part to the
# next by a conversation whose words are lost: those carry on without a panel (a context with no words, its action
# and step: isNoTalk), so the parts follow one another as the script chains them: the rules (Rule, "rule_close") and
# the first 转盘 (DialMovie1, 2107); the 猜拳 game (taskext/task2105_res HandGame, "handGame_Finish") and the second
# (2108); 推拉 (PushAndPull, "pushAndPull_Finish") and the third (2109); a fight (task 亚比 10754: "fightWin", 2110); the
# 故事书 (StoryBook, "closeStoryBook"), a film (PlayMovie) and the last talk ("2105_taskFinish": 69_1, 2111); the 酷玩协会's
# film when the 任务奖励 is closed. 乐乐兔 clicked in the middle carries on where the quest is. A lost fight
# ("fightLose") shows his line and the quest's name, whose choice fights again.
quest(2105, "加入酷玩协会", [2106, 2107, 2108, 2109, 2110, 2111], 11, [150], UNION_AREA, "amusementpark")
step_panels(2105, [2106, 2107, 2108, 2109, 2110, 2111])
scene_row("amusementpark", 2105, [2106, 2107, 2108, 2109, 2110, 2111], [2105])
_n2105 = "加入酷玩协会"
start["239_2105_amusementpark"] = xml(cx(LELETU, _leletu, ch(_n2105, starterId=2105, action="2105_starter")))
talk["239_2106_amusementpark"] = xml(cx(LELETU, "", action="2105_starter"))
talk["239_2106_nextTalk"] = xml(cx(LELETU, "", taskId=2106, action="2106_continueTalk"))
talk["239_2107_amusementpark"] = xml(cx(LELETU, "", action="2107_showMovie"))
talk["239_2107_nextTalk"] = xml(cx(LELETU, "", action="2107_startAlter"))
talk["239_2108_amusementpark"] = xml(cx(LELETU, "", action="2108_startGame"))
talk["239_2108_nextTalk"] = xml(cx(LELETU, "", action="2108_startAlter"))
talk["239_2109_amusementpark"] = xml(cx(LELETU, "", action="2109_startGame"))
talk["239_2109_nextTalk"] = xml(cx(LELETU, "", action="2109_startAlter"))
talk["239_2110_amusementpark"] = xml(cx(LELETU, "", action="2110_startFight"))
talk["239_2110_fightLose"] = xml(cx(LELETU, _leletu, ch(_n2105, action="2110_startFight")))
talk["239_2110_fightWin"] = xml(cx(LELETU, "", taskId=2110, action="2110_continueTalk"))
talk["239_2111_amusementpark"] = xml(cx(LELETU, "", action="2111_showBook"))
talk["239_2111_nextTalk"] = xml(cx(LELETU, "", action="2111_showMovie"))
talk["239_2111_lastTalk"] = xml(cx(LELETU, "", taskId=2111, action="2105_taskFinish"))

# ---------------------------------------------------------------- the 宇宙职业联盟's 职业 of 2010 (理想职业)
# The 职业考验 of 罗伯特 (机工魔导师), 杰米 (太空料理师) and 妮可 (星际艺人), September 2010 ("我的作品跟我的思想一样具有
# 爆炸性！来流星大陆家具店找我，接受机工魔导师的职业考验吧！", 奥拉周刊 7). Their scripts survive (taskext/task300, 315,
# 326), their names (the later TaskStarter: 理想职业-机工魔导师 …) and steps (TaskDefine) too; their conversations and
# panels are lost and no walkthrough shows them: each NPC says its own line of the 2013 data and the quest's name, with
# the actions the scripts answer. The quest that chose one 职业 of the three (296 联盟的邀请) needs the 2010 职业
# service (registerOccupation, occIntroPanel), which the 2013 client has no more: not taken; the three need nothing
# before them but the newbie quest (as their TaskStarter). Their place among the quests (宇宙职业联盟) is RECONSTRUCTED;
# their 任务奖励 (the 职业's 套装, which 联盟建设 asks to be worn) is in tasks.ts QUEST_REWARDS.
ROBERT, NICOLE, OSCAR, JAMIE, PUFFER = 70, 71, 72, 73, 74
_robert = D("我的作品跟我的思想一样具有爆炸性。")
_jamie = D("只有用心，才能做出最好的菜！")
_puffer = D("滋滋滋（电流声）")
# 300 理想职业-机工魔导师: 罗伯特 offers it in the 家具店; the rest is in his 魔力工坊 (the 2010 script set it in the 家具店
# of 2010; the 家具店 of 2012–13 has no room for it: taskext/task300 is served with its scene name furnitureshop made
# furnitureshop2, all.sh; RECONSTRUCTED where it happens, and that the start takes one there). 罗伯特 hangs from his 滑轮
# (task302 HuaLunInteract: 滑轮, 绳子, 夹子 dragged to the hook, "70_301_furnitureshop"; the first try fails,
# "70_301_rescueFailed", then the weight), 301 when he is down; 303 told; 304 炎冰, 黑玄石 and 硬树胶 (TaskDefine 14: 38,
# 56, 85); 305 told; 306 his parts sorted (ClassifyPanel, "70_306_furnitureshop"); 307 the 科技组装机
# ("70_307_beginMakeFurniture", "70_307_notEnoughMaterial"; FurniturePanel: "制作完成，快告诉罗伯特吧！"); 308 told.
_n300 = "理想职业-机工魔导师"
quest(300, _n300, [301, 303, 304, 305, 306, 307, 308], 11, [150], UNION_AREA, "furnitureshop2",
      step_types={304: (14, "0|38:1,56:1,85:1")})
step_panels(300, [301, 303, 304, 305, 306, 307, 308])
# The script is the room's once the quest is begun (not for its start: its 罗伯特 is set up when the room starts).
scene_row("furnitureshop2", 300, [301, 303, 304, 305, 306, 307, 308])
start["70_300_furnitureshop"] = xml(cx(ROBERT, _robert, ch(_n300, starterId=300, nextScene="furnitureshop2")))
talk["70_301_furnitureshop2"] = xml(cx(ROBERT, _robert, ch(_n300, action="70_301_furnitureshop")))
talk["70_301_rescueFailed"] = xml(cx(ROBERT, _robert, ch(_n300, action="70_301_rescueFailed")))
talk["70_303_furnitureshop2"] = xml(cx(ROBERT, _robert, ch(_n300, taskId=303)))
# The materials' step (304, an item step) ends when the server sees them; one gathered or bought after 303 is seen
# when 罗伯特 is told (the choice names the step: TaskExtension 10-2 settles the item steps).
talk["70_304_furnitureshop2"] = xml(cx(ROBERT, _robert, ch(_n300, taskId=304)))
talk["70_305_furnitureshop2"] = xml(cx(ROBERT, _robert, ch(_n300, taskId=305)))
talk["70_306_furnitureshop2"] = xml(cx(ROBERT, _robert, ch(_n300, action="70_306_furnitureshop")))
talk["70_307_furnitureshop2"] = xml(cx(ROBERT, _robert, ch(_n300)))
talk["70_307_beginMakeFurniture"] = xml(cx(ROBERT, _robert, ch(_n300)))
talk["70_307_notEnoughMaterial"] = xml(cx(ROBERT, _robert, ch(_n300)))
talk["70_308_furnitureshop2"] = xml(cx(ROBERT, _robert, ch(_n300, taskId=308)))
# 315 理想职业-太空料理师 (飞碟美食塔): 316 杰米 told; 317 常青藤, 雪盐, 阳光果, 电火石 and 人鱼之泪, two of each (TaskDefine 14:
# 58, 83, 42, 40, 79); 318 told, and 霹雳河豚 stands by the 料理台 (task315 Task319Initialler); 319 its stones and wood
# cleared and the oven lit (CombineCookerPanel, "73_319_getOven"); 320 the dish cooked (CookPanel) and tasted by 霹雳河豚
# ("74_320_restaurant": "goodTaste" or "badTaste"; "74_320_goodTaste" takes the oven away); 321 told.
_n315 = "理想职业-太空料理师"
quest(315, _n315, [316, 317, 318, 319, 320, 321], 11, [150], UNION_AREA, "restaurant",
      step_types={317: (14, "0|58:2,83:2,42:2,40:2,79:2")})
step_panels(315, [316, 317, 318, 319, 320, 321])
scene_row("restaurant", 315, [316, 317, 318, 319, 320, 321])
start["73_315_restaurant"] = xml(cx(JAMIE, _jamie, ch(_n315, starterId=315)))
talk["73_316_restaurant"] = xml(cx(JAMIE, _jamie, ch(_n315, taskId=316)))
# Likewise the ingredients' step (317): told to 杰米.
talk["73_317_restaurant"] = xml(cx(JAMIE, _jamie, ch(_n315, taskId=317)))
talk["73_318_restaurant"] = xml(cx(JAMIE, _jamie, ch(_n315, taskId=318)))
talk["73_319_restaurant"] = xml(cx(JAMIE, _jamie, ch(_n315)))
talk["73_319_getOven"] = xml(cx(JAMIE, _jamie, ch(_n315, taskId=319, action="73_319_getOven")))
talk["73_320_restaurant"] = xml(cx(JAMIE, _jamie, ch(_n315)))
talk["74_320_restaurant"] = xml(cx(PUFFER, _puffer, ch(_n315, action="74_320_restaurant")))
talk["74_320_goodTaste"] = xml(cx(PUFFER, _puffer, ch(_n315, taskId=320, action="74_320_goodTaste")))
talk["74_320_badTaste"] = xml(cx(PUFFER, _puffer, ch(_n315)))
talk["73_321_restaurant"] = xml(cx(JAMIE, _jamie, ch(_n315, taskId=321)))

# 326 理想职业-星际艺人: 妮可 offers it in the 服装店; the rest is in her 制衣间, where the start takes one (as 300: the 服装店 of
# 2010 was wider; taskext/task326 is served with its scene name clothesshop made clothesshop2 and its backGround made
# taskGround, the room's layer moved to fit, all.sh and ScenePatches; RECONSTRUCTED where), and 奥斯卡 (72) in 奥拉广场.
# 327 told; 328 the 星际艺人 quiz (EssayPanel, six questions, four right: the system talk "EssayPassed", which sets
# "openDiagram"; "tryAgainEssay" again); 329 the 服装 made on the 2010 things (Diagram, Suit, Rack, Clipper, Piece, Ball,
# Cloth, Can, Can2 and their films), ending with 妮可's free talk "71_clothesshop_talk" ("removeMess": the 舞衣 shown,
# tasks.ts STEP_GIFTS); 330 奥斯卡 ("onOscarClick": his free talk "72_starland_withClothes", "beginDjMax": game/djmax,
# "72_starland_djMaxWin" or "…Fail"); 331 told.
_nicole = D("一起来DANCE吧！青春的舞步不要停！")
_oscar = D("见证传奇的时刻到了！")
_n326 = "理想职业-星际艺人"
quest(326, _n326, [327, 328, 329, 330, 331], 11, [150], UNION_AREA, "clothesshop2")
step_panels(326, [327, 328, 329, 330, 331])
scene_row("clothesshop2", 326, [327, 328, 329, 331])
scene_row("starland", 326, [330])
start["71_326_clothesshop"] = xml(cx(NICOLE, _nicole, ch(_n326, starterId=326, nextScene="clothesshop2")))
talk["71_327_clothesshop2"] = xml(cx(NICOLE, _nicole, ch(_n326, taskId=327)))
talk["71_328_clothesshop2"] = xml(cx(NICOLE, _nicole, ch(_n326, action="tryAgainEssay")))
talk["0_0_EssayPassed"] = xml(cx(NICOLE, _nicole, ch(_n326, action="openDiagram", taskId=328)))
talk["71_329_clothesshop2"] = xml(cx(NICOLE, _nicole, ch(_n326)))
talk["71_clothesshop_talk"] = xml(cx(NICOLE, _nicole, ch(_n326, action="removeMess", taskId=329)))
talk["72_330_starland"] = xml(cx(OSCAR, _oscar, ch(_n326, action="onOscarClick")))
talk["72_starland_withClothes"] = xml(cx(OSCAR, _oscar, ch(_n326, action="beginDjMax")))
talk["72_starland_djMaxFail"] = xml(cx(OSCAR, _oscar, ch(_n326, action="beginDjMax")))
talk["72_starland_djMaxWin"] = xml(cx(OSCAR, _oscar, ch(_n326, taskId=330)))
talk["71_331_clothesshop2"] = xml(cx(NICOLE, _nicole, ch(_n326, taskId=331)))

doc = [
    "The main quests of 异空间's areas of 2010–12 (比特区: 废墟中的机器人, 混乱的数码城, 奇怪的机械工厂, 神奇的霹雳,",
    "and its side quests 机甲勇士 and 小依舞的梦想, whose words are 4399's videos';",
    "海文花园: 天空与大地的传说, 天空指针, 大地符文, 长老的愤怒, 许愿星, February 2012 scripts, walkthroughs 15909-15915,",
    "4399's videos of them, and its side quests 隐藏的变色蜥蜴 (walkthrough 16292, video) and 毛毛球找伙伴 (no walkthrough:",
    "panels only);",
    "雷鸣大陆: 无敌的神秘机器, 从天而降的来客, 摧毁雷霆光罩, 争分夺秒的营救, 执着的托尔索, 终结雷霆光罩, walkthroughs 15916-15922),",
    "which the January 2013 client no longer had: the later task/taskdefines and task/tasknpc keep nothing of them",
    "(no defines, no conversations, no scene rows). What survives: their scripts (taskext/task372, task401 of",
    "February 2012 in game/; task382 and task418 as their 2015 uploads), their task panels taskpanel/tp<id> (the",
    "text of every step, the 任务奖励), the 2011 主线 panel task/primarytask (the chains and their first words) and",
    "百田's own walkthroughs of 27 February 2012 (aola.100bt.com/renwugonglue/15902, 15903, 15907, 15908; 15909, 15910,",
    "15911, 15913, 15915; 15916, 15917, 15918, 15920, 15921, 15922) with",
    "screenshots of some of the conversations. RECONSTRUCTED: the steps' order (the panels' and the scripts'), the",
    "starters (372 and 437 after the newbie quest 150, at 霹雳 and the 彩虹预言者; the others start by themselves after",
    "the one before), the scene table",
    "rows (from where the scripts act), and every conversation but the lines the screenshots and 4399's videos show,",
    "which are word for word (" + str(len(REAL)) + " lines: they are listed in real_lines), and the task panels' step texts",
    "used where a line is lost (" + str(len(set(PANEL))) + ", in panel_lines); where a quest is reported to an NPC whom no video",
    "shows, the NPC's own line of the 2013 data (" + str(len(set(DEFAULT))) + ", in default_lines) and the quest's button. The rewards are",
    "the server's (tasks.ts QUEST_REWARDS).",
]
json.dump({"_doc": doc, "real_lines": REAL, "panel_lines": sorted(set(PANEL)), "default_lines": sorted(set(DEFAULT)), "defines": defines, "starters": starters, "panels": panels, "te": te,
           "talk": talk, "start": start}, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(defines), "defines,", len(talk), "talks,", len(start), "starts,", len(REAL), "real lines")
