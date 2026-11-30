# 아이폰 단축어 '문자를 가계부에' 만들기 (서명 전 파일).
# 하는 일: 받은 글(문자 내용) → URL 인코드 → https://amerikwano.github.io/asset-app/sms?text=<인코딩> 열기
# 서명은 맥에서: shortcuts sign --mode anyone --input sms-to-ledger-unsigned.shortcut --output public/sms-to-ledger.shortcut
import plistlib, sys, uuid

BASE = 'https://amerikwano.github.io/asset-app/sms?text='
A, B = str(uuid.uuid4()).upper(), str(uuid.uuid4()).upper()
pos = len(BASE.encode('utf-16-le')) // 2  # 단축어는 UTF-16 위치를 쓴다

actions = [
    {'WFWorkflowActionIdentifier': 'is.workflow.actions.urlencode',
     'WFWorkflowActionParameters': {
         'UUID': A, 'WFEncodeMode': 'Encode',
         'WFInput': {'Value': {'Type': 'ExtensionInput'}, 'WFSerializationType': 'WFTextTokenAttachment'}}},
    {'WFWorkflowActionIdentifier': 'is.workflow.actions.url',
     'WFWorkflowActionParameters': {
         'UUID': B,
         'WFURLActionURL': {'Value': {'string': BASE + '￼',
                                      'attachmentsByRange': {f'{{{pos}, 1}}': {'OutputUUID': A, 'Type': 'ActionOutput', 'OutputName': 'URL Encoded Text'}}},
                            'WFSerializationType': 'WFTextTokenString'}}},
    {'WFWorkflowActionIdentifier': 'is.workflow.actions.openurl',
     'WFWorkflowActionParameters': {
         'WFInput': {'Value': {'OutputUUID': B, 'Type': 'ActionOutput', 'OutputName': 'URL'}, 'WFSerializationType': 'WFTextTokenAttachment'}}},
]
wf = {
    'WFWorkflowActions': actions,
    'WFWorkflowClientVersion': '2302.0.4',
    'WFWorkflowMinimumClientVersion': 900,
    'WFWorkflowMinimumClientVersionString': '900',
    'WFWorkflowIcon': {'WFWorkflowIconStartColor': 4282601983, 'WFWorkflowIconGlyphNumber': 59511},
    'WFWorkflowImportQuestions': [],
    'WFWorkflowTypes': [],
    'WFWorkflowHasShortcutInputVariables': True,
    'WFWorkflowInputContentItemClasses': ['WFStringContentItem', 'WFRichTextContentItem', 'WFGenericFileContentItem'],
    'WFWorkflowOutputContentItemClasses': [],
    'WFQuickActionSurfaces': [],
}
out = sys.argv[1] if len(sys.argv) > 1 else 'sms-to-ledger-unsigned.shortcut'
with open(out, 'wb') as f:
    plistlib.dump(wf, f, fmt=plistlib.FMT_BINARY)
print('written', out)
